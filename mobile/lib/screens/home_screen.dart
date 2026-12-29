import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kalandurai_mobile/services/auth_service.dart';
import 'package:kalandurai_mobile/services/meeting_service.dart';
import 'package:kalandurai_mobile/screens/create_meeting_screen.dart';
import 'package:kalandurai_mobile/screens/join_meeting_screen.dart';
import 'package:kalandurai_mobile/screens/meeting_room_screen.dart';

/// Home screen: the meetings you host (loaded from the server) and quick actions.
/// Hand-written: the generated version showed two hard-coded sample meetings.
class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Map<String, dynamic>> _meetings = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await MeetingService.listMyMeetings();
      if (!mounted) return;
      setState(() => _meetings = list);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _open(Widget screen) async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => screen));
    if (mounted) _load();
  }

  String _when(Map<String, dynamic> m) {
    final date = (m['date'] ?? '').toString();
    final time = (m['time'] ?? '').toString();
    return time.isEmpty ? date : '$date at $time';
  }

  Widget _body() {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(_error!, textAlign: TextAlign.center),
          const SizedBox(height: 12),
          OutlinedButton(onPressed: _load, child: const Text('Try again')),
        ]),
      );
    }
    if (_meetings.isEmpty) {
      return const Center(
        child: Text('No meetings yet.\nTap + to create one, or the phone button to join one.',
            textAlign: TextAlign.center),
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(
        itemCount: _meetings.length,
        itemBuilder: (context, i) {
          final m = _meetings[i];
          final id = (m['meetingId'] ?? m['id']).toString();
          return Card(
            margin: const EdgeInsets.symmetric(vertical: 8),
            child: ListTile(
              title: Text((m['title'] ?? 'Meeting').toString()),
              subtitle: Text('Meeting ID $id\n${_when(m)}${m['hasPasscode'] == true ? ' · passcode set' : ''}'),
              isThreeLine: true,
              onLongPress: () {
                Clipboard.setData(ClipboardData(text: id));
                ScaffoldMessenger.of(context)
                    .showSnackBar(const SnackBar(content: Text('Meeting ID copied')));
              },
              trailing: IconButton(
                tooltip: 'Start',
                icon: const Icon(Icons.play_arrow),
                onPressed: () => _open(MeetingRoomScreen(meetingId: id)),
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Kalandurai'),
        centerTitle: true,
        actions: [
          IconButton(
            tooltip: 'Sign out',
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await AuthService.logout();
              if (!mounted) return;
              Navigator.pushReplacementNamed(context, '/login');
            },
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('My meetings', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Expanded(child: _body()),
          ],
        ),
      ),
      floatingActionButton: Column(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          FloatingActionButton(
            heroTag: 'create',
            tooltip: 'Create meeting',
            onPressed: () => _open(const CreateMeetingScreen()),
            child: const Icon(Icons.add),
          ),
          const SizedBox(height: 16),
          FloatingActionButton(
            heroTag: 'join',
            tooltip: 'Join meeting',
            onPressed: () => _open(const JoinMeetingScreen()),
            child: const Icon(Icons.call),
          ),
        ],
      ),
    );
  }
}
