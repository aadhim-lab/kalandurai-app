import 'package:flutter/material.dart';

/// Kalandurai brand: a warm meeting place. Violet for trust, sunset orange for warmth.
/// Hand-written (the generated app used the default blue Material theme).
class Brand {
  static const violet = Color(0xFF5B3DF5);
  static const violetDeep = Color(0xFF2A1B7A);
  static const night = Color(0xFF0E0B24);
  static const nightCard = Color(0xFF1B1640);
  static const sunset = Color(0xFFFF8A3D);
  static const coral = Color(0xFFFF5C6C);
  static const mint = Color(0xFF2ED3A0);

  static const heroGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF3A23C9), violet, Color(0xFFB04BD8)],
  );
  static const warmGradient = LinearGradient(colors: [sunset, coral]);

  static ThemeData theme() {
    final scheme = ColorScheme.fromSeed(seedColor: violet, primary: violet, secondary: sunset);
    final rounded = RoundedRectangleBorder(borderRadius: BorderRadius.circular(16));
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: const Color(0xFFF6F4FF),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        titleTextStyle: TextStyle(color: night, fontSize: 18, fontWeight: FontWeight.w700),
        iconTheme: IconThemeData(color: night),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
        enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFE4E0F7))),
        focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: violet, width: 1.6)),
        errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: coral)),
        prefixIconColor: violet,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: violet,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(54),
          shape: rounded,
          elevation: 0,
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(shape: rounded, textStyle: const TextStyle(fontWeight: FontWeight.w700)),
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18), side: const BorderSide(color: Color(0xFFECE8FB))),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(backgroundColor: violet, foregroundColor: Colors.white),
    );
  }
}

/// The app mark: two overlapping speech bubbles in a gradient square.
class BrandMark extends StatelessWidget {
  final double size;
  const BrandMark({Key? key, this.size = 56}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: Brand.warmGradient,
        borderRadius: BorderRadius.circular(size * 0.3),
        boxShadow: [BoxShadow(color: Brand.sunset.withOpacity(.45), blurRadius: size * .4, offset: Offset(0, size * .12))],
      ),
      child: Icon(Icons.forum_rounded, color: Colors.white, size: size * 0.55),
    );
  }
}

/// Gradient header used on the sign-in and sign-up screens.
class BrandHeader extends StatelessWidget {
  final String title;
  final String subtitle;
  const BrandHeader({Key? key, required this.title, required this.subtitle}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return Container(
      padding: EdgeInsets.fromLTRB(24, top + 28, 24, 36),
      decoration: const BoxDecoration(
        gradient: Brand.heroGradient,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(32)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(children: [
            BrandMark(size: 44),
            SizedBox(width: 12),
            Text('Kalandurai',
                style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: .3)),
          ]),
          const SizedBox(height: 28),
          Text(title, style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800, height: 1.15)),
          const SizedBox(height: 8),
          Text(subtitle, style: TextStyle(color: Colors.white.withOpacity(.82), fontSize: 15, height: 1.4)),
        ],
      ),
    );
  }
}
