import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kalandurai/services/invite_share.dart';
import 'package:kalandurai/services/meeting_service.dart';
import 'package:kalandurai/theme.dart';

/// Share a meeting and add people to it by email. People who already use Kalandurai see the meeting in
/// their list and join without the passcode; anyone else gets the link. Hand-written.
class MeetingPeopleScreen extends StatefulWidget {
  final String meetingId;
  final String title;
  final String? link;
  final String passcode;
  final bool isHost;

  const MeetingPeopleScreen({
    Key? key,
    required this.meetingId,
    this.title = '',
    this.link,
    this.passcode = '',
    this.isHost = true,
  }) : super(key: key);

  @override
  State<MeetingPeopleScreen> createState() => _MeetingPeopleScreenState();
}

final _emailPattern = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');

/// Splits what the user typed into email addresses (commas, spaces, semicolons or new lines).
List<String> parseEmails(String text) => text
    .split(RegExp(r'[\s,;]+'))
    .map((e) => e.trim().toLowerCase())
    .where((e) => e.isNotEmpty)
    .toSet()
    .toList();

class _MeetingPeopleScreenState extends State<MeetingPeopleScreen> {
  final _emails = TextEditingController();
  List<Map<String, dynamic>> _invited = const [];
  String _host = '';
  bool _loading = true;
  bool _adding = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _emails.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final data = await MeetingService.people(widget.meetingId);
      if (!mounted) return;
      final host = data['host'];
      setState(() {
        _host = host is Map ? (host['name'] ?? host['email'] ?? '').toString() : '';
        _invited = (data['invited'] is List ? data['invited'] as List : const [])
            .whereType<Map<String, dynamic>>()
            .toList();
        _error = null;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _toast(String text) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));

  Future<void> _share() =>
      InviteShare.share(meetingId: widget.meetingId, title: widget.title, link: widget.link, passcode: widget.passcode);

  Future<void> _add() async {
    final emails = parseEmails(_emails.text);
    if (emails.isEmpty) return _toast('Type one or more email addresses.');
    final wrong = emails.where((e) => !_emailPattern.hasMatch(e)).toList();
    if (wrong.isNotEmpty) return _toast('Check this address: ${wrong.first}');
    setState(() => _adding = true);
    try {
      final result = await MeetingService.addPeople(meetingId: widget.meetingId, emails: emails);
      if (!mounted) return;
      _emails.clear();
      final added = (result['added'] is List ? result['added'] as List : const []).length;
      final missing = (result['notOnKalandurai'] is List ? result['notOnKalandurai'] as List : const [])
          .map((e) => e.toString())
          .toList();
      if (added > 0) _toast(added == 1 ? 'Added 1 person.' : 'Added $added people.');
      await _load();
      if (missing.isNotEmpty && mounted) _offerLink(missing);
    } catch (e) {
      if (mounted) _toast(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _adding = false);
    }
  }

  void _offerLink(List<String> missing) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Not on Kalandurai yet'),
        content: Text('${missing.join(', ')} ${missing.length == 1 ? "doesn't" : "don't"} have an account. '
            'Send them the meeting link so they can join.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Later')),
          FilledButton.icon(
            icon: const Icon(Icons.send_rounded, size: 18),
            onPressed: () {
              Navigator.pop(ctx);
              _share();
            },
            label: const Text('Send link'),
          ),
        ],
      ),
    );
  }

  Future<void> _remove(String email) async {
    try {
      await MeetingService.removePerson(widget.meetingId, email);
      await _load();
    } catch (e) {
      if (mounted) _toast(e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    final link = InviteShare.linkFor(widget.meetingId, widget.link);
    return Scaffold(
      appBar: AppBar(title: const Text('Invite people')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(gradient: Brand.heroGradient, borderRadius: BorderRadius.circular(22)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(widget.title.isEmpty ? 'Your meeting' : widget.title,
                  style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text('ID ${InviteShare.spacedId(widget.meetingId)}',
                  style: TextStyle(color: Colors.white.withOpacity(.9), letterSpacing: 1.2, fontWeight: FontWeight.w600)),
              const SizedBox(height: 4),
              Text(link, style: TextStyle(color: Colors.white.withOpacity(.75), fontSize: 12.5)),
              const SizedBox(height: 14),
              Row(children: [
                Expanded(
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: Brand.sunset),
                    onPressed: _share,
                    icon: const Icon(Icons.share_rounded, size: 18),
                    label: const Text('Share invite'),
                  ),
                ),
                const SizedBox(width: 10),
                IconButton.filledTonal(
                  tooltip: 'Copy link',
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: link));
                    _toast('Link copied');
                  },
                  icon: const Icon(Icons.link_rounded),
                ),
              ]),
            ]),
          ),
          const SizedBox(height: 22),
          const Text('Add people by email', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          const Text('They see this meeting on their Kalandurai home and can join without the passcode.',
              style: TextStyle(color: Colors.black54, height: 1.35)),
          const SizedBox(height: 12),
          TextField(
            controller: _emails,
            keyboardType: TextInputType.emailAddress,
            minLines: 1,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'Email addresses',
              hintText: 'asha@example.com, ravi@example.com',
              prefixIcon: Icon(Icons.alternate_email_rounded),
            ),
          ),
          const SizedBox(height: 12),
          ElevatedButton.icon(
            onPressed: _adding ? null : _add,
            icon: _adding
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : const Icon(Icons.person_add_alt_1_rounded),
            label: const Text('Add to meeting'),
          ),
          const SizedBox(height: 24),
          const Text('In this meeting', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          if (_loading)
            const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator()))
          else if (_error != null)
            Text(_error!, style: const TextStyle(color: Colors.black54))
          else ...[
            if (_host.isNotEmpty)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const CircleAvatar(backgroundColor: Brand.violet, child: Icon(Icons.star_rounded, color: Colors.white)),
                title: Text(_host),
                subtitle: const Text('Host'),
              ),
            if (_invited.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 8),
                child: Text('Nobody added yet.', style: TextStyle(color: Colors.black45)),
              ),
            ..._invited.map((p) {
              final email = (p['email'] ?? '').toString();
              final name = (p['name'] ?? email).toString();
              return ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  backgroundColor: Brand.violet.withOpacity(.12),
                  child: Text(name.isEmpty ? '?' : name[0].toUpperCase(),
                      style: const TextStyle(color: Brand.violet, fontWeight: FontWeight.w800)),
                ),
                title: Text(name),
                subtitle: Text(email),
                trailing: widget.isHost
                    ? IconButton(
                        tooltip: 'Remove',
                        icon: const Icon(Icons.person_remove_alt_1_outlined),
                        onPressed: () => _remove(email),
                      )
                    : null,
              );
            }),
          ],
        ],
      ),
    );
  }
}
