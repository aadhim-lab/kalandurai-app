import 'dart:math' as math;

import 'package:flutter/material.dart';

/// A soft kolam (pulli kolam) pattern: a grid of dots with looping petals, drawn behind chats.
/// Hand-written; gives Kalandurai chats their own look.
class KolamBackground extends StatelessWidget {
  final Widget child;
  final Color color;
  const KolamBackground({Key? key, required this.child, this.color = const Color(0xFF5B3DF5)}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return CustomPaint(painter: _KolamPainter(color.withOpacity(.07)), child: child);
  }
}

class _KolamPainter extends CustomPainter {
  final Color color;
  _KolamPainter(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    const step = 46.0;
    final dot = Paint()..color = color;
    final line = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4;
    for (double y = step / 2; y < size.height + step; y += step) {
      for (double x = step / 2; x < size.width + step; x += step) {
        canvas.drawCircle(Offset(x, y), 1.8, dot);
        // Four petals looping around each dot, rotated on alternate rows.
        final turn = ((y / step).floor() % 2 == 0) ? 0.0 : math.pi / 4;
        for (int i = 0; i < 4; i++) {
          final a = turn + i * math.pi / 2;
          final c = Offset(x + math.cos(a) * 9, y + math.sin(a) * 9);
          canvas.drawOval(Rect.fromCenter(center: c, width: 10, height: 10), line);
        }
      }
    }
  }

  @override
  bool shouldRepaint(covariant _KolamPainter old) => old.color != color;
}
