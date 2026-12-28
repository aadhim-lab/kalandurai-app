import 'package:flutter/material.dart';
import 'package:kalandurai/screens/splash_screen.dart';
import 'package:kalandurai/screens/login_screen.dart';
import 'package:kalandurai/screens/signup_screen.dart';
import 'package:kalandurai/screens/home_screen.dart';
import 'package:kalandurai/screens/create_meeting_screen.dart';
import 'package:kalandurai/screens/join_meeting_screen.dart';
import 'package:kalandurai/screens/meeting_room_screen.dart';

void main() {
  runApp(const KalanduraiApp());
}

class KalanduraiApp extends StatelessWidget {
  const KalanduraiApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Kalandurai',
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.blue),
      ),
      initialRoute: '/',
      routes: {
        '/': (context) => const SplashScreen(),
        '/login': (context) => const LoginScreen(),
        '/signup': (context) => const SignupScreen(),
        '/home': (context) => const HomeScreen(),
        '/create_meeting': (context) => const CreateMeetingScreen(),
        '/join_meeting': (context) => const JoinMeetingScreen(),
        '/meeting_room': (context) {
          final args = ModalRoute.of(context)?.settings.arguments;
          return MeetingRoomScreen(meetingId: args is String ? args : '');
        },
      },
      debugShowCheckedModeBanner: false,
    );
  }
}