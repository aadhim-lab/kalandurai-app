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
  List<RemoteParticipant> _participants = [];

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
      final liveKitApiSecret = String.fromEnvironment('LIVEKIT_API_SECRET', defaultValue: '');

      if (liveKitUrl.isEmpty || liveKitApiKey.isEmpty || liveKitApiSecret.isEmpty) {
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
      
      // Listen for participant updates
      _room.onParticipantConnected = (participant) {
        setState(() {
          _participants.add(participant);
        });
      };
      
      _room.onParticipantDisconnected = (participant) {
        setState(() {
          _participants.removeWhere((p) => p.sid == participant.sid);
        });
      };
      
      // Add local participant
      setState(() {
        _participants = [RoomParticipant(_room.localParticipant)];
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error connecting to meeting: $e')),
      );
    }
  }

  /// Toggles microphone mute state
  void _toggleMute() {
    setState(() {
      _isMuted = !_isMuted;
      // In a real implementation, this would call _room.localParticipant.mute()
    });
  }

  /// Toggles camera on/off
  void _toggleCamera() {
    setState(() {
      _isCameraOff = !_isCameraOff;
      // In a real implementation, this would call _room.localParticipant.setCameraEnabled()
    });
  }

  /// Starts/stops screen sharing
  void _toggleScreenShare() {
    setState(() {
      _isScreenSharing = !_isScreenSharing;
      // In a real implementation, this would start/stop screen sharing
    });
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
              gridDelegate: const SliverGridDelegateWithFixedCrossDimension(
                crossAxisDimension: 150,
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
              ),
              itemCount: _participants.length,
              itemBuilder: (context, index) {
                final participant = _participants[index];
                return VideoWidget(
                  participant: participant,
                  isMuted: false, // Would be set based on participant state
                  isCameraOff: false, // Would be set based on participant state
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
                  icon: const Icon(Icons.raise_hand),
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
