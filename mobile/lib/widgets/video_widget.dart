import 'package:flutter/material.dart';
import 'package:livekit_client/livekit_client.dart';
import 'package:kalandurai/theme.dart';

/// One participant tile: video (or an initials avatar), name, mic state, raised hand and speaking glow.
/// Hand-written redesign of the generated tile.
class VideoWidget extends StatelessWidget {
  final bool isLocal;
  final bool isMuted;
  final bool isCameraOff;
  final bool isSpeaking;
  final bool handRaised;
  final bool isScreenShare;
  final bool mirror;
  final String? participantName;
  final VideoTrack? track;

  const VideoWidget({
    Key? key,
    required this.isLocal,
    required this.isMuted,
    required this.isCameraOff,
    this.isSpeaking = false,
    this.handRaised = false,
    this.isScreenShare = false,
    this.mirror = true,
    this.participantName,
    this.track,
  }) : super(key: key);

  String get _initials {
    final parts = (participantName ?? '?').trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return '?';
    return parts.take(2).map((p) => p[0].toUpperCase()).join();
  }

  @override
  Widget build(BuildContext context) {
    final name = participantName ?? (isLocal ? 'You' : 'Guest');
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      decoration: BoxDecoration(
        color: Brand.nightCard,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: isSpeaking ? Brand.mint : Colors.white.withOpacity(.06), width: isSpeaking ? 2.5 : 1),
        boxShadow: isSpeaking ? [BoxShadow(color: Brand.mint.withOpacity(.35), blurRadius: 18)] : const [],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (track != null && !isCameraOff)
            VideoTrackRenderer(
              track!,
              fit: isScreenShare ? VideoViewFit.contain : VideoViewFit.cover,
              mirrorMode: isLocal && mirror && !isScreenShare ? VideoViewMirrorMode.mirror : VideoViewMirrorMode.off,
            )
          else
            Center(
              child: Container(
                width: 76,
                height: 76,
                decoration: const BoxDecoration(shape: BoxShape.circle, gradient: Brand.heroGradient),
                alignment: Alignment.center,
                child: Text(_initials,
                    style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800)),
              ),
            ),
          Positioned(
            left: 10,
            bottom: 10,
            right: 10,
            child: Row(children: [
              Flexible(
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(color: Colors.black.withOpacity(.55), borderRadius: BorderRadius.circular(12)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(isMuted ? Icons.mic_off_rounded : Icons.mic_rounded,
                        size: 14, color: isMuted ? Brand.coral : Colors.white),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(isScreenShare ? '$name · screen' : name,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w600)),
                    ),
                  ]),
                ),
              ),
            ]),
          ),
          if (handRaised)
            Positioned(
              top: 10,
              right: 10,
              child: Container(
                padding: const EdgeInsets.all(8),
                decoration: const BoxDecoration(shape: BoxShape.circle, gradient: Brand.warmGradient),
                child: const Text('✋', style: TextStyle(fontSize: 16)),
              ),
            ),
        ],
      ),
    );
  }
}
