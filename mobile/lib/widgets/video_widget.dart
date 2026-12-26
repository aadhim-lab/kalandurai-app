import 'package:flutter/material.dart';

/// Custom video widget for displaying participant streams

class VideoWidget extends StatelessWidget {
  final bool isLocal;
  final bool isMuted;
  final bool isCameraOff;
  final String? participantName;

  const VideoWidget({
    Key? key,
    required this.isLocal,
    required this.isMuted,
    required this.isCameraOff,
    this.participantName,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey[300]!),
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Video display area
          Container(
            width: double.infinity,
            height: double.infinity,
            color: isLocal ? Colors.blue[100] : Colors.grey[200],
            child: Center(
              child: isCameraOff
                  ? Icon(
                      Icons.videocam_off,
                      size: 48,
                      color: Colors.grey[500],
                    )
                  : Icon(
                      Icons.videocam,
                      size: 48,
                      color: Colors.blue[700],
                    ),
            ),
          ),
          // Participant name overlay
          Positioned(
            bottom: 8,
            left: 8,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.black54,
                borderRadius: BorderRadius.circular(4),
              ),
              child: Text(
                participantName ?? (isLocal ? 'You' : 'Participant'),
                style: const TextStyle(color: Colors.white, fontSize: 12),
              ),
            ),
          ),
          // Mute indicator
          Positioned(
            top: 8,
            right: 8,
            child: isMuted
                ? Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: Colors.red[700],
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.mic_off, size: 12, color: Colors.white),
                  )
                : Container(),
          ),
        ],
      ),
    );
  }
}
