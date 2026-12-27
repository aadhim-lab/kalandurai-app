import 'package:flutter/material.dart';

/// Meeting control panel widget for video meeting interface

class MeetingControls extends StatelessWidget {
  final bool isMuted;
  final bool isCameraOff;
  final bool isScreenSharing;
  final bool isHandRaised;
  final VoidCallback onMuteToggle;
  final VoidCallback onCameraToggle;
  final VoidCallback onScreenShareToggle;
  final VoidCallback onRaiseHand;
  final VoidCallback onEndCall;

  const MeetingControls({
    Key? key,
    required this.isMuted,
    required this.isCameraOff,
    required this.isScreenSharing,
    required this.isHandRaised,
    required this.onMuteToggle,
    required this.onCameraToggle,
    required this.onScreenShareToggle,
    required this.onRaiseHand,
    required this.onEndCall,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.grey[100],
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          // Mute button
          IconButton(
            icon: Icon(
              isMuted ? Icons.mic_off : Icons.mic,
              color: isMuted ? Colors.red : Colors.blue,
            ),
            onPressed: onMuteToggle,
            tooltip: isMuted ? 'Unmute' : 'Mute',
          ),

          // Camera toggle button
          IconButton(
            icon: Icon(
              isCameraOff ? Icons.videocam_off : Icons.videocam,
              color: isCameraOff ? Colors.red : Colors.blue,
            ),
            onPressed: onCameraToggle,
            tooltip: isCameraOff ? 'Turn Camera On' : 'Turn Camera Off',
          ),

          // Raise hand button
          IconButton(
            icon: Icon(
              isHandRaised ? Icons.handshake : Icons.raise_hand_outlined,
              color: isHandRaised ? Colors.yellow : Colors.blue,
            ),
            onPressed: onRaiseHand,
            tooltip: isHandRaised ? 'Lower Hand' : 'Raise Hand',
          ),

          // Screen share button
          IconButton(
            icon: Icon(
              isScreenSharing ? Icons.screen_share : Icons.share,
              color: isScreenSharing ? Colors.green : Colors.blue,
            ),
            onPressed: onScreenShareToggle,
            tooltip: isScreenSharing ? 'Stop Sharing' : 'Share Screen',
          ),

          // End call button
          IconButton(
            icon: const Icon(Icons.call_end, color: Colors.red),
            onPressed: onEndCall,
            tooltip: 'End Call',
          ),
        ],
      ),
    );
  }
}