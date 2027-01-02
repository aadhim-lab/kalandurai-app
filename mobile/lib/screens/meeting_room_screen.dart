import 'dart:convert';
import 'dart:io' show Platform;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_background/flutter_background.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart' show Helper;
import 'package:livekit_client/livekit_client.dart';
import 'package:kalandurai/screens/meeting_people_screen.dart';
import 'package:kalandurai/services/meeting_service.dart';
import 'package:kalandurai/theme.dart';
import 'package:kalandurai/widgets/video_widget.dart';

/// Live meeting room backed by LiveKit. Hand-written.
///
/// The backend mints the access token (POST /api/meetings/join); the app only receives the token and server URL.
/// Android screen sharing needs the user's capture permission and a media-projection foreground service, which the
/// generated version never started (Android then closes the app).
class MeetingRoomScreen extends StatefulWidget {
  final String meetingId;
  final String passcode;
  final String title;
  final String? link;
  final bool isHost;

  const MeetingRoomScreen(
      {Key? key, required this.meetingId, this.passcode = '', this.title = '', this.link, this.isHost = true})
      : super(key: key);

  @override
  State<MeetingRoomScreen> createState() => _MeetingRoomScreenState();
}

const _handTopic = 'kalandurai.hand';

class _MeetingRoomScreenState extends State<MeetingRoomScreen> {
  Room? _room;
  EventsListener<RoomEvent>? _listener;
  bool _connecting = true;
  String? _error;
  bool _micOn = true;
  bool _cameraOn = true;
  bool _frontCamera = true;
  bool _screenSharing = false;
  bool _busyShare = false;
  bool _handRaised = false;
  final Set<String> _raisedHands = {};

  bool get _isAndroid => !kIsWeb && Platform.isAndroid;

  @override
  void initState() {
    super.initState();
    _connect();
  }

  Future<void> _connect() async {
    setState(() {
      _connecting = true;
      _error = null;
    });
    try {
      final join = await MeetingService.joinMeeting(meetingId: widget.meetingId, passcode: widget.passcode);
      final room = Room(
        roomOptions: const RoomOptions(
          adaptiveStream: true,
          dynacast: true,
          defaultCameraCaptureOptions: CameraCaptureOptions(cameraPosition: CameraPosition.front),
          defaultVideoPublishOptions: VideoPublishOptions(simulcast: true),
        ),
      );
      final listener = room.createListener();
      listener
        ..on<RoomDisconnectedEvent>((event) {
          if (mounted && event.reason != DisconnectReason.clientInitiated) {
            setState(() => _error = 'The call was disconnected.');
          }
        })
        ..on<ParticipantConnectedEvent>((_) {
          if (_handRaised) _sendHand(); // tell newcomers our hand is up
          _refresh();
        })
        ..on<ParticipantDisconnectedEvent>((e) {
          _raisedHands.remove(e.participant.identity);
          _refresh();
        })
        ..on<DataReceivedEvent>((e) {
          if (e.topic != _handTopic) return;
          try {
            final up = (jsonDecode(utf8.decode(e.data)) as Map)['up'] == true;
            final who = e.participant?.identity ?? e.participantIdentity;
            up ? _raisedHands.add(who) : _raisedHands.remove(who);
            _refresh();
          } catch (_) {}
        })
        ..on<LocalTrackUnpublishedEvent>((e) {
          if (e.publication.source == TrackSource.screenShareVideo && _screenSharing) {
            _screenSharing = false; // stopped from the system notification or by Android
            _stopBackground();
          }
          _refresh();
        })
        ..on<ActiveSpeakersChangedEvent>((_) => _refresh())
        ..on<TrackSubscribedEvent>((_) => _refresh())
        ..on<TrackUnsubscribedEvent>((_) => _refresh())
        ..on<TrackMutedEvent>((_) => _refresh())
        ..on<TrackUnmutedEvent>((_) => _refresh())
        ..on<LocalTrackPublishedEvent>((_) => _refresh());

      await room.connect(join.url, join.token);
      _room = room;
      _listener = listener;
      await room.localParticipant?.setMicrophoneEnabled(_micOn);
      await room.localParticipant?.setCameraEnabled(_cameraOn);
    } catch (e) {
      _error = 'Could not join the meeting: ${e.toString().replaceFirst('Exception: ', '')}';
    }
    if (mounted) setState(() => _connecting = false);
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _toast(String text) {
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  Future<bool> _run(Future<void> Function(LocalParticipant p) action, String what) async {
    final local = _room?.localParticipant;
    if (local == null) return false;
    try {
      await action(local);
      return true;
    } catch (e) {
      _toast('Could not $what. Please try again.');
      return false;
    } finally {
      _refresh();
    }
  }

  Future<void> _toggleMic() async {
    final next = !_micOn;
    if (await _run((p) => p.setMicrophoneEnabled(next), 'change the microphone')) _micOn = next;
    _refresh();
  }

  Future<void> _toggleCamera() async {
    final next = !_cameraOn;
    if (await _run((p) => p.setCameraEnabled(next), 'change the camera')) _cameraOn = next;
    _refresh();
  }

  LocalVideoTrack? get _cameraTrack {
    for (final pub in _room?.localParticipant?.videoTrackPublications ?? const <LocalTrackPublication>[]) {
      if (pub.source == TrackSource.camera && pub.track is LocalVideoTrack) return pub.track as LocalVideoTrack;
    }
    return null;
  }

  Future<void> _flipCamera() async {
    final track = _cameraTrack;
    if (track == null) {
      _toast('Turn your camera on first.');
      return;
    }
    final next = !_frontCamera;
    try {
      await track.setCameraPosition(next ? CameraPosition.front : CameraPosition.back);
      _frontCamera = next;
    } catch (_) {
      _toast('This phone could not switch cameras.');
    }
    _refresh();
  }

  /// Android: ask to capture the screen, then run the media-projection foreground service, then publish.
  Future<bool> _startBackground() async {
    if (!_isAndroid) return true;
    if (!await Helper.requestCapturePermission()) return false;
    const config = FlutterBackgroundAndroidConfig(
      notificationTitle: 'Kalandurai',
      notificationText: 'You are sharing your screen in a meeting.',
      notificationImportance: AndroidNotificationImportance.normal,
      notificationIcon: AndroidResource(name: 'ic_launcher', defType: 'mipmap'),
    );
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        final ok = await FlutterBackground.initialize(androidConfig: config);
        if (!ok) return false;
        if (!FlutterBackground.isBackgroundExecutionEnabled) {
          return await FlutterBackground.enableBackgroundExecution();
        }
        return true;
      } catch (_) {
        await Future<void>.delayed(const Duration(seconds: 1));
      }
    }
    return false;
  }

  Future<void> _stopBackground() async {
    if (!_isAndroid) return;
    try {
      if (FlutterBackground.isBackgroundExecutionEnabled) await FlutterBackground.disableBackgroundExecution();
    } catch (_) {}
  }

  Future<void> _toggleScreenShare() async {
    final local = _room?.localParticipant;
    if (local == null || _busyShare) return;
    setState(() => _busyShare = true);
    try {
      if (_screenSharing) {
        await local.setScreenShareEnabled(false);
        _screenSharing = false;
        await _stopBackground();
      } else {
        if (!await _startBackground()) {
          _toast('Screen sharing needs your permission to capture the screen.');
          return;
        }
        await local.setScreenShareEnabled(true, captureScreenAudio: false);
        _screenSharing = true;
        _toast('You are sharing your screen. Others can see everything on it.');
      }
    } catch (e) {
      _screenSharing = false;
      await _stopBackground();
      _toast('Could not share your screen on this phone.');
    } finally {
      if (mounted) setState(() => _busyShare = false);
    }
  }

  Future<void> _sendHand() async {
    try {
      await _room?.localParticipant
          ?.publishData(utf8.encode(jsonEncode({'up': _handRaised})), reliable: true, topic: _handTopic);
    } catch (_) {}
  }

  Future<void> _toggleHand() async {
    setState(() => _handRaised = !_handRaised);
    await _sendHand();
  }

  Future<void> _leave() async {
    if (_screenSharing) await _stopBackground();
    await _room?.disconnect();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  void dispose() {
    _stopBackground();
    _listener?.dispose();
    _room?.disconnect();
    _room?.dispose();
    super.dispose();
  }

  Widget _tile(Participant p, {bool screen = false}) {
    VideoTrack? video;
    var muted = true;
    for (final pub in p.videoTrackPublications) {
      final isScreen = pub.source == TrackSource.screenShareVideo;
      if (isScreen != screen) continue;
      if (pub.track is VideoTrack) {
        video = pub.track as VideoTrack;
        muted = pub.muted;
      }
    }
    final local = p is LocalParticipant;
    final name = local ? 'You' : (p.name.isNotEmpty ? p.name : p.identity);
    return VideoWidget(
      key: ValueKey('${p.identity}-${screen ? 's' : 'c'}'),
      track: video,
      isLocal: local,
      isMuted: !p.isMicrophoneEnabled(),
      isCameraOff: video == null || muted,
      isSpeaking: !screen && p.isSpeaking,
      handRaised: !screen && (local ? _handRaised : _raisedHands.contains(p.identity)),
      isScreenShare: screen,
      mirror: _frontCamera,
      participantName: name,
    );
  }

  Widget _stage() {
    final room = _room!;
    final people = <Participant>[
      if (room.localParticipant != null) room.localParticipant!,
      ...room.remoteParticipants.values,
    ];
    // Someone else's screen share takes the stage; our own is not shown back to us.
    final sharer = room.remoteParticipants.values.where((p) => p.isScreenShareEnabled()).cast<Participant?>().firstWhere(
          (_) => true,
          orElse: () => null,
        );
    if (sharer != null) {
      return Column(children: [
        Expanded(child: Padding(padding: const EdgeInsets.fromLTRB(12, 4, 12, 8), child: _tile(sharer, screen: true))),
        SizedBox(
          height: 132,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
            children: people
                .map((p) => Padding(
                    padding: const EdgeInsets.only(right: 8), child: SizedBox(width: 104, child: _tile(p))))
                .toList(),
          ),
        ),
      ]);
    }
    if (people.length == 2) {
      // One-to-one: the other person full screen, you in a corner.
      return Stack(children: [
        Positioned.fill(child: Padding(padding: const EdgeInsets.fromLTRB(12, 4, 12, 12), child: _tile(people[1]))),
        Positioned(right: 24, bottom: 24, width: 112, height: 160, child: _tile(people[0])),
      ]);
    }
    return GridView.count(
      crossAxisCount: people.length <= 1 ? 1 : 2,
      childAspectRatio: people.length <= 1 ? .62 : .78,
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
      children: people.map((p) => _tile(p)).toList(),
    );
  }

  Widget _topBar() {
    final count = (_room?.remoteParticipants.length ?? 0) + 1;
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 6, 12, 8),
      child: Row(children: [
        InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: () {
            Clipboard.setData(ClipboardData(text: widget.meetingId));
            _toast('Meeting ID copied. Share it so others can join.');
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(color: Colors.white.withOpacity(.08), borderRadius: BorderRadius.circular(14)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.copy_rounded, size: 15, color: Colors.white70),
              const SizedBox(width: 8),
              Text(widget.meetingId,
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, letterSpacing: 1.4)),
            ]),
          ),
        ),
        const SizedBox(width: 8),
        if (_screenSharing)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(gradient: Brand.warmGradient, borderRadius: BorderRadius.circular(14)),
            child: const Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(Icons.screen_share_rounded, size: 15, color: Colors.white),
              SizedBox(width: 6),
              Text('Sharing', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12.5)),
            ]),
          ),
        const Spacer(),
        IconButton(
          tooltip: 'Invite people',
          icon: const Icon(Icons.person_add_alt_1_rounded, color: Colors.white),
          onPressed: () => Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => MeetingPeopleScreen(
                  meetingId: widget.meetingId,
                  title: widget.title,
                  link: widget.link,
                  passcode: widget.passcode,
                  isHost: widget.isHost),
            ),
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(color: Colors.white.withOpacity(.08), borderRadius: BorderRadius.circular(14)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.people_alt_rounded, size: 16, color: Colors.white70),
            const SizedBox(width: 6),
            Text('$count', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
          ]),
        ),
      ]),
    );
  }

  Widget _controls() {
    final ready = _room != null;
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
      decoration: BoxDecoration(color: Brand.nightCard, borderRadius: BorderRadius.circular(26)),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          _RoundButton(
            icon: _micOn ? Icons.mic_rounded : Icons.mic_off_rounded,
            label: _micOn ? 'Mute' : 'Unmute',
            off: !_micOn,
            onTap: ready ? _toggleMic : null,
          ),
          _RoundButton(
            icon: _cameraOn ? Icons.videocam_rounded : Icons.videocam_off_rounded,
            label: _cameraOn ? 'Camera' : 'Camera off',
            off: !_cameraOn,
            onTap: ready ? _toggleCamera : null,
          ),
          _RoundButton(
            icon: Icons.cameraswitch_rounded,
            label: _frontCamera ? 'Front' : 'Back',
            onTap: ready && _cameraOn ? _flipCamera : null,
          ),
          _RoundButton(
            icon: _screenSharing ? Icons.stop_screen_share_rounded : Icons.screen_share_rounded,
            label: _screenSharing ? 'Stop' : 'Share',
            active: _screenSharing,
            busy: _busyShare,
            onTap: ready ? _toggleScreenShare : null,
          ),
          _RoundButton(
            icon: Icons.back_hand_rounded,
            label: _handRaised ? 'Lower' : 'Hand',
            active: _handRaised,
            onTap: ready ? _toggleHand : null,
          ),
          _RoundButton(icon: Icons.call_end_rounded, label: 'Leave', danger: true, onTap: _leave),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    if (_connecting) {
      body = const Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          CircularProgressIndicator(color: Colors.white),
          SizedBox(height: 16),
          Text('Joining…', style: TextStyle(color: Colors.white70)),
        ]),
      );
    } else if (_error != null) {
      body = Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.wifi_off_rounded, color: Colors.white54, size: 48),
            const SizedBox(height: 14),
            Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, height: 1.4)),
            const SizedBox(height: 18),
            FilledButton(onPressed: _connect, child: const Text('Try again')),
            TextButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text('Back', style: TextStyle(color: Colors.white70))),
          ]),
        ),
      );
    } else {
      body = Column(children: [_topBar(), Expanded(child: _stage()), _controls()]);
    }
    return PopScope(
      canPop: _room == null,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _leave();
      },
      child: Scaffold(backgroundColor: Brand.night, body: SafeArea(child: body)),
    );
  }
}

class _RoundButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback? onTap;
  final bool off;
  final bool active;
  final bool danger;
  final bool busy;
  const _RoundButton({
    required this.icon,
    required this.label,
    required this.onTap,
    this.off = false,
    this.active = false,
    this.danger = false,
    this.busy = false,
  });

  @override
  Widget build(BuildContext context) {
    final Color bg = danger
        ? Brand.coral
        : active
            ? Brand.sunset
            : off
                ? Colors.white
                : Colors.white.withOpacity(.1);
    final Color fg = off && !danger && !active ? Brand.night : Colors.white;
    return Opacity(
      opacity: onTap == null ? .4 : 1,
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Material(
          color: bg,
          shape: const CircleBorder(),
          child: InkWell(
            customBorder: const CircleBorder(),
            onTap: busy ? null : onTap,
            child: SizedBox(
              width: 48,
              height: 48,
              child: busy
                  ? Padding(padding: const EdgeInsets.all(14), child: CircularProgressIndicator(strokeWidth: 2, color: fg))
                  : Icon(icon, color: fg, size: 22),
            ),
          ),
        ),
        const SizedBox(height: 5),
        Text(label, style: const TextStyle(color: Colors.white70, fontSize: 11)),
      ]),
    );
  }
}
