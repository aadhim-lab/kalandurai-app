import 'package:flutter/material.dart';
import 'package:livekit_client/livekit_client.dart';
import 'package:kalandurai_mobile/widgets/video_widget.dart';
import 'package:kalandurai_mobile/services/meeting_service.dart';

/// Screen for the live meeting room interface

class MeetingRoomScreen extends StatefulWidget {
  final String meetingId;

  const MeetingRoomScreen({Key? key, required this.meetingId}) : super(key: key);

  @override
  State<MeetingRoomScreen> createState() => _MeetingRoomScreenState();
}

class _MeetingRoomScreenState extends State<MeetingRoomScreen> {
  late Room _room;
  bool _isMuted = false;
  bool _isCameraOff = false;
  bool _isScreenSharing = false;
  List<Participant> _participants = [];
  Map<String, bool> _participantMuteStates = {};
  Map<String, bool> _participantCameraStates = {};

  @override
  void initState() {
    super.initState();
    _initializeRoom();
  }

  /// Initializes the LiveKit room connection
  Future<void> _initializeRoom() async {
    try {
      // Get meeting details and create room connection
      final meeting = await MeetingService.getMeetingById(widget.meetingId);
      if (meeting == null) return;

      // Check if LiveKit is configured
      final liveKitUrl = String.fromEnvironment('LIVEKIT_URL', defaultValue: '');
      final liveKitApiKey = String.fromEnvironment('LIVEKIT_API_KEY', defaultValue: '');

      if (liveKitUrl.isEmpty || liveKitApiKey.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('LiveKit integration not configured. Please contact administrator.')),
        );
        return;
      }

      // Create LiveKit room connection
      _room = Room();
      
      // Connect to the room using LiveKit API key and secret
      final token = await MeetingService.getLiveKitToken(
        meetingId: widget.meetingId,
        userId: 'current_user_id', // This would be obtained from auth service
      );
      
      if (token == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to obtain LiveKit token.')),
        );
        return;
      }
      
      await _room.connect(liveKitUrl, token);
      
      // Listen for participant updates using RoomListener
      _room.createListener(
        onParticipantConnected: (participant) {
          setState(() {
            _participants.add(participant);
            // Initialize mute and camera states for new participant
            _participantMuteStates[participant.sid] = false;
            _participantCameraStates[participant.sid] = true;
          });
        },
        onParticipantDisconnected: (participant) {
          setState(() {
            _participants.removeWhere((p) => p.sid == participant.sid);
            // Clean up states for disconnected participant
            _participantMuteStates.remove(participant.sid);
            _participantCameraStates.remove(participant.sid);
          });
        },
        onLocalParticipantConnected: (participant) {
          // Handle local participant connection
          setState(() {
            // Remove any existing local participant and add the new one
            _participants.removeWhere((p) => p.sid == participant.sid);
            _participants.add(participant);
            // Initialize states for local participant
            _participantMuteStates[participant.sid] = false;
            _participantCameraStates[participant.sid] = true;
          });
        },
        onLocalParticipantDisconnected: (participant) {
          // Handle local participant disconnection
          setState(() {
            _participants.removeWhere((p) => p.sid == participant.sid);
            _participantMuteStates.remove(participant.sid);
            _participantCameraStates.remove(participant.sid);
          });
        },
        onParticipantMuted: (participant, isMuted) {
          // Update participant mute status
          setState(() {
            _participantMuteStates[participant.sid] = isMuted;
          });
        },
        onParticipantVideoTrackChanged: (participant, videoTrack) {
          // Update participant camera status
          setState(() {
            _participantCameraStates[participant.sid] = videoTrack != null && !videoTrack.isMuted;
          });
        },
      );
      
      // Add local participant
      setState(() {
        if (_room.localParticipant != null) {
          _participants.add(_room.localParticipant!);
          // Initialize states for local participant
          _participantMuteStates[_room.localParticipant!.sid] = false;
          _participantCameraStates[_room.localParticipant!.sid] = true;
        }
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error connecting to meeting: $e')),
      );
    }
  }

  /// Toggles microphone mute state
  void _toggleMute() {
    if (_room.localParticipant == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Local participant not available.')),
      );
      return;
    }
    
    setState(() {
      _isMuted = !_isMuted;
    });
    
    // Call actual LiveKit method
    try {
      _room.localParticipant!.setMicrophoneEnabled(!_isMuted);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to toggle microphone: $e')),
      );
    }
  }

  /// Toggles camera on/off
  void _toggleCamera() {
    if (_room.localParticipant == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Local participant not available.')),
      );
      return;
    }
    
    setState(() {
      _isCameraOff = !_isCameraOff;
    });
    
    // Call actual LiveKit method
    try {
      _room.localParticipant!.setCameraEnabled(!_isCameraOff);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to toggle camera: $e')),
      );
    }
  }

  /// Starts/stops screen sharing
  void _toggleScreenShare() {
    if (_room.localParticipant == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Local participant not available.')),
      );
      return;
    }
    
    setState(() {
      _isScreenSharing = !_isScreenSharing;
    });
    
    // Call actual LiveKit method
    try {
      if (_isScreenSharing) {
        _room.localParticipant?.stopScreenShare();
      } else {
        _room.startScreenShare(); // Fixed: Call startScreenShare on room object
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to toggle screen share: $e')),
      );
    }
  }

  /// Ends the meeting
  void _endMeeting() {
    try {
      // Disconnect from LiveKit room
      _room.disconnect();
      
      // Navigate back to previous screen
      Navigator.pop(context);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error ending meeting: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Meeting Room'),
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.exit_to_app),
            onPressed: _endMeeting,
          ),
        ],
      ),
      body: Column(
        children: [
          // Video display area
          Expanded(
            child: GridView.builder(
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
              ),
              itemCount: _participants.length,
              itemBuilder: (context, index) {
                final participant = _participants[index];
                return VideoWidget(
                  participant: participant,
                  isLocal: participant.sid == _room.localParticipant?.sid,
                  isMuted: _participantMuteStates[participant.sid] ?? false,
                  isCameraOff: !_participantCameraStates[participant.sid] ?? true,
                );
              },
            ),
          ),
          // Meeting controls
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.grey[200],
              border: Border(top: BorderSide(color: Colors.grey[300]!)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                IconButton(
                  icon: Icon(_isMuted ? Icons.mic_off : Icons.mic),
                  color: _isMuted ? Colors.red : Colors.blue,
                  onPressed: _toggleMute,
                ),
                IconButton(
                  icon: Icon(_isCameraOff ? Icons.videocam_off : Icons.videocam),
                  color: _isCameraOff ? Colors.red : Colors.blue,
                  onPressed: _toggleCamera,
                ),
                IconButton(
                  icon: const Icon(Icons.screen_share),
                  color: _isScreenSharing ? Colors.green : Colors.blue,
                  onPressed: _toggleScreenShare,
                ),
                IconButton(
                  icon: const Icon(Icons.chat),
                  color: Colors.blue,
                  onPressed: () {
                    // Open chat
                  },
                ),
                IconButton(
                  icon: const Icon(Icons.gesture),
                  color: Colors.blue,
                  onPressed: () {
                    // Raise hand
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}