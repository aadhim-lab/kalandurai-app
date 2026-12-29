import 'package:flutter/material.dart';
import 'package:kalandurai_mobile/services/auth_service.dart';
import 'package:kalandurai_mobile/screens/login_screen.dart';
import 'package:kalandurai_mobile/screens/home_screen.dart';
import 'package:kalandurai_mobile/theme.dart';

/// Branded splash while the app checks for a saved sign-in. Hand-written.
class SplashScreen extends StatefulWidget {
  const SplashScreen({Key? key}) : super(key: key);

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _navigateToNextScreen();
  }

  Future<void> _navigateToNextScreen() async {
    final results = await Future.wait([
      AuthService.isAuthenticated(),
      Future<void>.delayed(const Duration(milliseconds: 1200)),
    ]);
    if (!mounted) return;
    final signedIn = results.first as bool;
    Navigator.pushReplacement(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 400),
        pageBuilder: (_, __, ___) => signedIn ? const HomeScreen() : const LoginScreen(),
        transitionsBuilder: (_, a, __, child) => FadeTransition(opacity: a, child: child),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: Brand.heroGradient),
        child: Center(
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: .85, end: 1),
            duration: const Duration(milliseconds: 900),
            curve: Curves.easeOutBack,
            builder: (_, v, child) => Transform.scale(scale: v, child: child),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const BrandMark(size: 92),
                const SizedBox(height: 22),
                const Text('Kalandurai',
                    style: TextStyle(color: Colors.white, fontSize: 34, fontWeight: FontWeight.w800, letterSpacing: .5)),
                const SizedBox(height: 6),
                Text('Meet. Talk. Together.',
                    style: TextStyle(color: Colors.white.withOpacity(.8), fontSize: 15, letterSpacing: 1.2)),
                const SizedBox(height: 36),
                const SizedBox(
                    width: 26, height: 26, child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
