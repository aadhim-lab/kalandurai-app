import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kalandurai/screens/meeting_room_screen.dart';
import 'package:kalandurai/theme.dart';

/// Join a meeting by its ID and optional passcode. Hand-written redesign.
class JoinMeetingScreen extends StatefulWidget {
  /// Filled in when the screen is opened from a meeting link.
  final String initialMeetingId;

  const JoinMeetingScreen({Key? key, this.initialMeetingId = ''}) : super(key: key);

  @override
  State<JoinMeetingScreen> createState() => _JoinMeetingScreenState();
}

class _JoinMeetingScreenState extends State<JoinMeetingScreen> {
  final TextEditingController _meetingIdController = TextEditingController();
  final TextEditingController _passcodeController = TextEditingController();
  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();

  @override
  void initState() {
    super.initState();
    _meetingIdController.text = widget.initialMeetingId;
  }

  @override
  void dispose() {
    _meetingIdController.dispose();
    _passcodeController.dispose();
    super.dispose();
  }

  Future<void> _joinMeeting() async {
    if (!_formKey.currentState!.validate()) return;
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => MeetingRoomScreen(
          meetingId: _meetingIdController.text.replaceAll(RegExp(r'\D'), ''),
          passcode: _passcodeController.text.trim(),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Join a meeting')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(gradient: Brand.heroGradient, borderRadius: BorderRadius.circular(22)),
              child: Row(children: [
                const Icon(Icons.groups_rounded, color: Colors.white, size: 40),
                const SizedBox(width: 14),
                Expanded(
                  child: Text('Open the invite link, or type the 10-digit meeting ID. People the host added need no passcode.',
                      style: TextStyle(color: Colors.white.withOpacity(.92), height: 1.4)),
                ),
              ]),
            ),
            const SizedBox(height: 24),
            TextFormField(
              controller: _meetingIdController,
              decoration: const InputDecoration(labelText: 'Meeting ID', prefixIcon: Icon(Icons.tag_rounded)),
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9 ]')), LengthLimitingTextInputFormatter(14)],
              style: const TextStyle(fontSize: 20, letterSpacing: 2, fontWeight: FontWeight.w700),
              validator: (value) {
                if (value == null || value.trim().isEmpty) return 'Please enter a meeting ID';
                return null;
              },
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _passcodeController,
              obscureText: true,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                  labelText: 'Passcode (if you were given one)', prefixIcon: Icon(Icons.lock_outline_rounded)),
            ),
            const SizedBox(height: 28),
            ElevatedButton(onPressed: _joinMeeting, child: const Text('Join Meeting')),
          ],
        ),
      ),
    );
  }
}
