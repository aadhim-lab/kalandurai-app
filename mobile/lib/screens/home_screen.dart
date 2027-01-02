import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kalandurai_mobile/services/auth_service.dart';
import 'package:kalandurai_mobile/services/meeting_service.dart';
import 'package:kalandurai_mobile/screens/create_meeting_screen.dart';
import 'package:kalandurai_mobile/screens/join_meeting_screen.dart';
import 'package:kalandurai_mobile/screens/meeting_room_screen.dart';
import 'package:kalandurai_mobile/screens/meeting_people_screen.dart';
import 'package:kalandurai_mobile/services/invite_share.dart';
import 'package:kalandurai_mobile/services/deep_links.dart';
import 'package:kalandurai_mobile/theme.dart';

/// Home: quick actions, the meetings you host and the meetings people added you to (loaded from the server).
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
    DeepLinks.pendingMeeting.addListener(_openLink);
    WidgetsBinding.instance.addPostFrameCallback((_) => _openLink());
  }

  @override
  void dispose() {
    DeepLinks.pendingMeeting.removeListener(_openLink);
    super.dispose();
  }

  /// A meeting link was tapped: open Join with its ID filled in.
  void _openLink() {
    final id = DeepLinks.pendingMeeting.value;
    if (id == null || !mounted) return;
    DeepLinks.pendingMeeting.value = null;
    _open(JoinMeetingScreen(initialMeetingId: id));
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

  String get _greeting {
    final h = DateTime.now().hour;
    return h < 12 ? 'Good morning' : (h < 17 ? 'Good afternoon' : 'Good evening');
  }

  String _when(Map<String, dynamic> m) {
    final date = (m['date'] ?? '').toString();
    final time = (m['time'] ?? '').toString();
    return time.isEmpty ? date : '$date · $time';
  }

  Widget _header() {
    final top = MediaQuery.of(context).padding.top;
    return Container(
      padding: EdgeInsets.fromLTRB(20, top + 14, 12, 26),
      decoration: const BoxDecoration(
        gradient: Brand.heroGradient,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const BrandMark(size: 36),
          const SizedBox(width: 10),
          const Text('Kalandurai', style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w800)),
          const Spacer(),
          IconButton(
            tooltip: 'Sign out',
            icon: const Icon(Icons.logout_rounded, color: Colors.white),
            onPressed: () async {
              await AuthService.logout();
              if (!mounted) return;
              Navigator.pushReplacementNamed(context, '/login');
            },
          ),
        ]),
        const SizedBox(height: 22),
        Text(_greeting, style: TextStyle(color: Colors.white.withOpacity(.8), fontSize: 15)),
        const SizedBox(height: 4),
        const Text('Ready to meet?', style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 20),
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: Row(children: [
            Expanded(
              child: _ActionTile(
                icon: Icons.videocam_rounded,
                label: 'New meeting',
                gradient: Brand.warmGradient,
                onTap: () => _open(const CreateMeetingScreen()),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _ActionTile(
                icon: Icons.add_call,
                label: 'Join',
                color: Colors.white.withOpacity(.16),
                onTap: () => _open(const JoinMeetingScreen()),
              ),
            ),
          ]),
        ),
      ]),
    );
  }

  Widget _list() {
    if (_loading) return const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()));
    if (_error != null) {
      return Padding(
        padding: const EdgeInsets.all(32),
        child: Column(children: [
          Text(_error!, textAlign: TextAlign.center),
          const SizedBox(height: 12),
          OutlinedButton(onPressed: _load, child: const Text('Try again')),
        ]),
      );
    }
    if (_meetings.isEmpty) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(32, 36, 32, 32),
        child: Column(children: [
          Icon(Icons.event_available_rounded, size: 56, color: Brand.violet.withOpacity(.35)),
          const SizedBox(height: 12),
          const Text('No meetings yet', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          const Text('Start a new meeting and share its link, or join one with an ID you were sent. Meetings people add you to show up here too.',
              textAlign: TextAlign.center, style: TextStyle(color: Colors.black54, height: 1.4)),
        ]),
      );
    }
    return Column(
      children: _meetings.map((m) {
        final id = (m['meetingId'] ?? m['id']).toString();
        final title = (m['title'] ?? 'Meeting').toString();
        final link = m['link']?.toString();
        final invited = m['role'] == 'invited';
        return Card(
          margin: const EdgeInsets.fromLTRB(16, 0, 16, 12),
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onLongPress: () {
              Clipboard.setData(ClipboardData(text: InviteShare.text(meetingId: id, title: title, link: link)));
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Invite copied')));
            },
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 4, 14),
              child: Row(children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                      color: (invited ? Brand.sunset : Brand.violet).withOpacity(.12),
                      borderRadius: BorderRadius.circular(14)),
                  child: Icon(invited ? Icons.mark_email_unread_rounded : Icons.video_call_rounded,
                      color: invited ? Brand.sunset : Brand.violet),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                    const SizedBox(height: 3),
                    Text(
                        invited
                            ? 'Invited by ${(m['host'] ?? 'the host').toString()}'
                            : 'ID ${InviteShare.spacedId(id)}${m['hasPasscode'] == true ? ' · 🔒' : ''}',
                        style: const TextStyle(color: Colors.black54, letterSpacing: .3)),
                    Text(_when(m), style: const TextStyle(color: Colors.black45, fontSize: 12.5)),
                  ]),
                ),
                FilledButton(
                  style: invited ? FilledButton.styleFrom(backgroundColor: Brand.sunset) : null,
                  onPressed: () => _open(MeetingRoomScreen(meetingId: id, title: title, link: link, isHost: !invited)),
                  child: Text(invited ? 'Join' : 'Start'),
                ),
                PopupMenuButton<String>(
                  tooltip: 'More',
                  onSelected: (v) {
                    if (v == 'share') {
                      InviteShare.share(meetingId: id, title: title, link: link);
                    } else {
                      _open(MeetingPeopleScreen(meetingId: id, title: title, link: link, isHost: !invited));
                    }
                  },
                  itemBuilder: (_) => const [
                    PopupMenuItem(value: 'share', child: ListTile(leading: Icon(Icons.share_rounded), title: Text('Share invite'))),
                    PopupMenuItem(
                        value: 'people', child: ListTile(leading: Icon(Icons.group_add_rounded), title: Text('Add people'))),
                  ],
                ),
              ]),
            ),
          ),
        );
      }).toList(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            _header(),
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 24, 20, 12),
              child: Text('Meetings', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
            ),
            _list(),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final Gradient? gradient;
  final Color? color;
  final VoidCallback onTap;
  const _ActionTile({required this.icon, required this.label, required this.onTap, this.gradient, this.color});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Ink(
          height: 92,
          decoration: BoxDecoration(gradient: gradient, color: color, borderRadius: BorderRadius.circular(20)),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(icon, color: Colors.white, size: 30),
            const SizedBox(height: 6),
            Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 15)),
          ]),
        ),
      ),
    );
  }
}
