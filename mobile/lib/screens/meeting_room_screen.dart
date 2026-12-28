import 'package:flutter/material.dart';
import 'package:livekit_client/livekit_client.dart';
import 'package:kalandurai/services/meeting_service.dart';
import 'package:kalandurai/widgets/video_widget.dart';

/// Live meeting room backed by LiveKit.
///
/// The backend mints the access token (POST /api/meetings/join); the app only
/// receives the token and server URL, never the LiveKit API secret.
class MeetingRoomScreen extends StatefulWidget {
  final String meetingId;
  final String passcode;

  const MeetingRoomScreen({Key? key, required this.meetingId, this.passcode = ''})
      : super(key: key);

  @override
  State<MeetingRoomScreen> createState() => _MeetingRoomScreenState();
}

class _MeetingRoomScreenState extends State<MeetingRoomScreen> {
  Room? _room;
  EventsListener<RoomEvent>? _listener;
  bool _connecting = true;
  String? _error;
  bool _micOn = true;
  bool _cameraOn = true;
  bool _screenSharing = false;
  bool _handRaised = false;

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
      final join = await MeetingService.joinMeeting(
        meetingId: widget.meetingId,
        passcode: widget.passcode,
      );
      final room = Room(
        roomOptions: const RoomOptions(
          adaptiveStream: true,
          dynacast: true,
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
        ..on<ParticipantConnectedEvent>((_) => _refresh())
        ..on<ParticipantDisconnectedEvent>((_) => _refresh())
        ..on<TrackSubscribedEvent>((_) => _refresh())
        ..on<TrackUnsubscribedEvent>((_) => _refresh())
        ..on<TrackMutedEvent>((_) => _refresh())
        ..on<TrackUnmutedEvent>((_) => _refresh())
        ..on<LocalTrackPublishedEvent>((_) => _refresh())
        ..on<LocalTrackUnpublishedEvent>((_) => _refresh());

      await room.connect(join.url, join.token);
      _room = room;
      _listener = listener;
      await room.localParticipant?.setMicrophoneEnabled(_micOn);
      await room.localParticipant?.setCameraEnabled(_cameraOn);
    } catch (e) {
      _error = 'Could not join the meeting: $e';
    }
    if (mounted) setState(() => _connecting = false);
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  Future<void> _run(Future<void> Function(LocalParticipant p) action, String what) async {
    final local = _room?.localParticipant;
    if (local == null) return;
    try {
      await action(local);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Could not $what: $e')));
      }
    }
    _refresh();
  }

  Future<void> _toggleMic() async {
    _micOn = !_micOn;
    await _run((p) => p.setMicrophoneEnabled(_micOn), 'change the microphone');
  }

  Future<void> _toggleCamera() async {
    _cameraOn = !_cameraOn;
    await _run((p) => p.setCameraEnabled(_cameraOn), 'change the camera');
  }

  Future<void> _toggleScreenShare() async {
    _screenSharing = !_screenSharing;
    await _run((p) => p.setScreenShareEnabled(_screenSharing), 'change screen sharing');
  }

  Future<void> _leave() async {
    await _room?.disconnect();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  void dispose() {
    _listener?.dispose();
    _room?.disconnect();
    _room?.dispose();
    super.dispose();
  }

  List<Widget> _tiles() {
    final room = _room;
    if (room == null) return const [];
    final participants = <Participant>[
      if (room.localParticipant != null) room.localParticipant!,
      ...room.remoteParticipants.values,
    ];
    return participants.map((p) {
      VideoTrack? video;
      for (final pub in p.videoTrackPublications) {
        final track = pub.track;
        if (track is VideoTrack && !pub.muted) {
          video = track;
          if (pub.source == TrackSource.screenShareVideo) break;
        }
      }
      final name = p.name.isNotEmpty ? p.name : p.identity;
      return VideoWidget(
        track: video,
        isLocal: p is LocalParticipant,
        isMuted: !p.isMicrophoneEnabled(),
        isCameraOff: video == null,
        participantName: p is LocalParticipant ? 'You' : name,
      );
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    if (_connecting) {
      body = const Center(child: CircularProgressIndicator());
    } else if (_error != null) {
      body = Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(_error!, textAlign: TextAlign.center),
              const SizedBox(height: 16),
              ElevatedButton(onPressed: _connect, child: const Text('Try again')),
            ],
          ),
        ),
      );
    } else {
      final tiles = _tiles();
      body = GridView.count(
        crossAxisCount: tiles.length <= 1 ? 1 : 2,
        mainAxisSpacing: 8,
        crossAxisSpacing: 8,
        padding: const EdgeInsets.all(8),
        children: tiles,
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text('Meeting ${widget.meetingId}'),
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.call_end),
            color: Colors.red,
            tooltip: 'Leave',
            onPressed: _leave,
          ),
        ],
      ),
      body: body,
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          color: Colors.grey[200],
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              IconButton(
                icon: Icon(_micOn ? Icons.mic : Icons.mic_off),
                color: _micOn ? Colors.blue : Colors.red,
                tooltip: _micOn ? 'Mute' : 'Unmute',
                onPressed: _room == null ? null : _toggleMic,
              ),
              IconButton(
                icon: Icon(_cameraOn ? Icons.videocam : Icons.videocam_off),
                color: _cameraOn ? Colors.blue : Colors.red,
                tooltip: _cameraOn ? 'Turn camera off' : 'Turn camera on',
                onPressed: _room == null ? null : _toggleCamera,
              ),
              IconButton(
                icon: Icon(_screenSharing ? Icons.stop_screen_share : Icons.screen_share),
                color: _screenSharing ? Colors.green : Colors.blue,
                tooltip: _screenSharing ? 'Stop sharing' : 'Share screen',
                onPressed: _room == null ? null : _toggleScreenShare,
              ),
              IconButton(
                icon: const Icon(Icons.back_hand),
                color: _handRaised ? Colors.amber : Colors.blue,
                tooltip: _handRaised ? 'Lower hand' : 'Raise hand',
                onPressed: () => setState(() => _handRaised = !_handRaised),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
