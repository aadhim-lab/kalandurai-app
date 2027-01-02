import 'package:flutter/material.dart';
import 'package:kalandurai/screens/meeting_people_screen.dart' show parseEmails;
import 'package:kalandurai/services/chat_service.dart';
import 'package:kalandurai/theme.dart';

/// Start a one-to-one chat, or a Circle (a named group of up to 50 people). Hand-written.
class NewChatScreen extends StatefulWidget {
  const NewChatScreen({Key? key}) : super(key: key);

  @override
  State<NewChatScreen> createState() => _NewChatScreenState();
}

class _NewChatScreenState extends State<NewChatScreen> {
  final _emails = TextEditingController();
  final _name = TextEditingController();
  bool _circle = false;
  bool _busy = false;

  @override
  void dispose() {
    _emails.dispose();
    _name.dispose();
    super.dispose();
  }

  void _toast(String t) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(t)));

  Future<void> _start() async {
    final emails = parseEmails(_emails.text);
    if (emails.isEmpty) return _toast('Type an email address.');
    if (!_circle && emails.length > 1) return _toast('For more than one person, turn on Circle and give it a name.');
    if (_circle && _name.text.trim().isEmpty) return _toast('Give your Circle a name.');
    setState(() => _busy = true);
    try {
      final chat = await ChatService.startChat(emails, title: _circle ? _name.text.trim() : '');
      if (!mounted) return;
      final missing = (chat['notOnKalandurai'] is List ? chat['notOnKalandurai'] as List : const []);
      if (missing.isNotEmpty) _toast('Not on Kalandurai yet: ${missing.join(', ')}');
      Navigator.pop(context, chat);
    } catch (e) {
      if (mounted) _toast(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_circle ? 'New Circle' : 'New chat')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          SegmentedButton<bool>(
            segments: const [
              ButtonSegment(value: false, icon: Icon(Icons.person_rounded), label: Text('One person')),
              ButtonSegment(value: true, icon: Icon(Icons.diversity_3_rounded), label: Text('Circle')),
            ],
            selected: {_circle},
            onSelectionChanged: (s) => setState(() => _circle = s.first),
          ),
          const SizedBox(height: 20),
          if (_circle) ...[
            TextField(
              key: const ValueKey('circle-name'),
              controller: _name,
              textCapitalization: TextCapitalization.words,
              maxLength: 80,
              decoration: const InputDecoration(labelText: 'Circle name', hintText: 'Family, Team, Friends…',
                  prefixIcon: Icon(Icons.auto_awesome_rounded)),
            ),
            const SizedBox(height: 8),
          ],
          TextField(
            key: const ValueKey('emails'),
            controller: _emails,
            keyboardType: TextInputType.emailAddress,
            minLines: 1,
            maxLines: _circle ? 4 : 1,
            decoration: InputDecoration(
              labelText: _circle ? 'Email addresses' : 'Their email',
              hintText: _circle ? 'asha@example.com, ravi@example.com' : 'asha@example.com',
              prefixIcon: const Icon(Icons.alternate_email_rounded),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            _circle
                ? 'Up to 50 people. Everyone in a Circle can chat and start a call for the whole Circle.'
                : 'They need a Kalandurai account. If they don\'t have one, share a meeting link with them instead.',
            style: const TextStyle(color: Colors.black54, height: 1.35),
          ),
          const SizedBox(height: 24),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: _circle ? Brand.sunset : Brand.violet),
            onPressed: _busy ? null : _start,
            icon: _busy
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : Icon(_circle ? Icons.group_add_rounded : Icons.chat_bubble_rounded),
            label: Text(_circle ? 'Create Circle' : 'Start chat'),
          ),
        ],
      ),
    );
  }
}
