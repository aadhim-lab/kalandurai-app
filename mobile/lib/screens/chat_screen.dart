import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kalandurai/screens/meeting_people_screen.dart' show parseEmails;
import 'package:kalandurai/screens/meeting_room_screen.dart';
import 'package:kalandurai/services/chat_format.dart';
import 'package:kalandurai/services/chat_service.dart';
import 'package:kalandurai/theme.dart';
import 'package:kalandurai/widgets/kolam_background.dart';

const reactionChoices = ['❤️', '👍', '😂', '🙏', '😮', '🔥'];

/// One chat or Circle: live messages, replies, reactions, pinned moments, read ticks and a one-tap call.
/// Hand-written.
class ChatScreen extends StatefulWidget {
  final int chatId;
  final String title;
  const ChatScreen({Key? key, required this.chatId, this.title = ''}) : super(key: key);

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _text = TextEditingController();
  final _scroll = ScrollController();
  List<Map<String, dynamic>> _messages = [];
  Map<String, dynamic> _chat = {};
  Map<String, dynamic>? _replyTo;
  bool _loading = true;
  bool _sending = false;
  bool _calling = false;
  String? _error;
  String? _typing;
  Timer? _typingClear;
  DateTime _lastTypingSent = DateTime.fromMillisecondsSinceEpoch(0);
  StreamSubscription<Map<String, dynamic>>? _live;

  bool get _isCircle => _chat['kind'] == 'circle';

  @override
  void initState() {
    super.initState();
    _load();
    _live = ChatLive.events.listen(_onEvent);
  }

  @override
  void dispose() {
    _live?.cancel();
    _typingClear?.cancel();
    _text.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final results = await Future.wait([ChatService.chat(widget.chatId), ChatService.messages(widget.chatId)]);
      if (!mounted) return;
      setState(() {
        _chat = results[0] as Map<String, dynamic>;
        _messages = List<Map<String, dynamic>>.from(results[1] as List);
        _error = null;
      });
      ChatService.markRead(widget.chatId);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _onEvent(Map<String, dynamic> e) {
    if (e['chatId'] != widget.chatId) {
      if (e['type'] == 'ready') _load(); // reconnected: catch up
      return;
    }
    switch (e['type']) {
      case 'message':
        final m = e['message'] as Map<String, dynamic>;
        if (_messages.any((x) => x['id'] == m['id'])) return;
        setState(() {
          _messages.add(m);
          _typing = null;
        });
        if (m['mine'] != true) ChatService.markRead(widget.chatId);
        if (m['kind'] == 'system') _refreshChat();
        break;
      case 'update':
        final m = e['message'] as Map<String, dynamic>;
        setState(() {
          final i = _messages.indexWhere((x) => x['id'] == m['id']);
          if (i >= 0) _messages[i] = m;
        });
        _refreshChat();
        break;
      case 'read':
        _refreshMessages();
        break;
      case 'typing':
        final who = (_chat['members'] is List ? _chat['members'] as List : const [])
            .cast<Map>()
            .firstWhere((p) => p['id'] == e['userId'], orElse: () => {});
        setState(() => _typing = _isCircle ? '${(who['name'] ?? 'Someone').toString().split(' ').first} is typing…' : 'typing…');
        _typingClear?.cancel();
        _typingClear = Timer(const Duration(seconds: 4), () {
          if (mounted) setState(() => _typing = null);
        });
        break;
    }
  }

  Future<void> _refreshMessages() async {
    try {
      final list = await ChatService.messages(widget.chatId);
      if (mounted) setState(() => _messages = List<Map<String, dynamic>>.from(list));
    } catch (_) {}
  }

  Future<void> _refreshChat() async {
    try {
      final c = await ChatService.chat(widget.chatId);
      if (mounted) setState(() => _chat = c);
    } catch (_) {}
  }

  void _toast(String t) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(t)));

  Future<void> _send([String? preset]) async {
    final body = (preset ?? _text.text).trim();
    if (body.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      final m = await ChatService.send(widget.chatId, body, replyTo: _replyTo?['id'] as int?);
      if (!mounted) return;
      if (preset == null) _text.clear();
      setState(() {
        _replyTo = null;
        if (!_messages.any((x) => x['id'] == m['id'])) _messages.add(m);
      });
    } catch (e) {
      if (mounted) _toast(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _onTyping(String _) {
    final now = DateTime.now();
    if (now.difference(_lastTypingSent).inSeconds >= 3) {
      _lastTypingSent = now;
      ChatLive.typing(widget.chatId);
    }
  }

  Future<void> _call() async {
    setState(() => _calling = true);
    try {
      final meeting = await ChatService.call(widget.chatId);
      if (!mounted) return;
      final id = (meeting['meetingId'] ?? meeting['id']).toString();
      await Navigator.push(context, MaterialPageRoute(
        builder: (_) => MeetingRoomScreen(meetingId: id, title: (meeting['title'] ?? '').toString(),
            link: meeting['link']?.toString()),
      ));
    } catch (e) {
      if (mounted) _toast(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _calling = false);
    }
  }

  void _joinCall(Map<String, dynamic> m) {
    final id = (m['meetingId'] ?? '').toString();
    if (id.isEmpty) return;
    Navigator.push(context, MaterialPageRoute(
      builder: (_) => MeetingRoomScreen(meetingId: id, title: (_chat['title'] ?? widget.title).toString(), isHost: m['mine'] == true),
    ));
  }

  Future<void> _actions(Map<String, dynamic> m) async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            child: Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
              for (final e in reactionChoices)
                InkWell(
                  borderRadius: BorderRadius.circular(24),
                  onTap: () => Navigator.pop(ctx, 'react:$e'),
                  child: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: m['myReaction'] == e ? Brand.violet.withOpacity(.12) : null,
                      shape: BoxShape.circle,
                    ),
                    child: Text(e, style: const TextStyle(fontSize: 26)),
                  ),
                ),
            ]),
          ),
          ListTile(leading: const Icon(Icons.reply_rounded), title: const Text('Reply'), onTap: () => Navigator.pop(ctx, 'reply')),
          ListTile(
            leading: Icon(m['pinned'] == true ? Icons.push_pin_outlined : Icons.push_pin_rounded),
            title: Text(m['pinned'] == true ? 'Unpin' : 'Pin this moment'),
            onTap: () => Navigator.pop(ctx, 'pin'),
          ),
          ListTile(leading: const Icon(Icons.copy_rounded), title: const Text('Copy'), onTap: () => Navigator.pop(ctx, 'copy')),
          if (m['myReaction'] != null)
            ListTile(
                leading: const Icon(Icons.remove_circle_outline_rounded),
                title: const Text('Remove my reaction'),
                onTap: () => Navigator.pop(ctx, 'react:')),
        ]),
      ),
    );
    if (choice == null || !mounted) return;
    try {
      if (choice.startsWith('react:')) {
        final emoji = choice.substring(6);
        final updated = await ChatService.react(widget.chatId, m['id'] as int, emoji == m['myReaction'] ? '' : emoji);
        _replace(updated);
      } else if (choice == 'reply') {
        setState(() => _replyTo = m);
      } else if (choice == 'pin') {
        _replace(await ChatService.pin(widget.chatId, m['id'] as int, m['pinned'] != true));
        _refreshChat();
      } else if (choice == 'copy') {
        await Clipboard.setData(ClipboardData(text: (m['body'] ?? '').toString()));
        _toast('Copied');
      }
    } catch (e) {
      if (mounted) _toast(e.toString().replaceFirst('Exception: ', ''));
    }
  }

  void _replace(Map<String, dynamic> m) {
    if (!mounted) return;
    setState(() {
      final i = _messages.indexWhere((x) => x['id'] == m['id']);
      if (i >= 0) _messages[i] = m;
    });
  }

  Future<void> _info() async {
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => _ChatInfo(chat: _chat, onChanged: _refreshChat, onLeft: () {
        Navigator.pop(ctx);
        Navigator.pop(context);
      }),
    );
  }

  // ---- building blocks ----

  Widget _pinnedBar() {
    final pinned = (_chat['pinned'] is List ? _chat['pinned'] as List : const []);
    if (pinned.isEmpty) return const SizedBox.shrink();
    final p = pinned.first as Map;
    return Material(
      color: Colors.white,
      child: InkWell(
        onTap: () => showModalBottomSheet<void>(
          context: context,
          showDragHandle: true,
          builder: (_) => ListView(shrinkWrap: true, children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text('Pinned moments', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            ),
            for (final m in pinned.cast<Map>())
              ListTile(
                leading: const Icon(Icons.push_pin_rounded, color: Brand.sunset),
                title: Text((m['body'] ?? '').toString()),
                subtitle: Text('${(m['sender']?['name'] ?? '')} · ${ChatFormat.time(m['createdAt']?.toString())}'),
              ),
          ]),
        ),
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFFEAE6FB)))),
          child: Row(children: [
            const Icon(Icons.push_pin_rounded, size: 18, color: Brand.sunset),
            const SizedBox(width: 10),
            Expanded(
              child: Text((p['body'] ?? '').toString(), maxLines: 1, overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontWeight: FontWeight.w600)),
            ),
            if (pinned.length > 1) Text('+${pinned.length - 1}', style: const TextStyle(color: Colors.black45)),
          ]),
        ),
      ),
    );
  }

  Widget _bubble(Map<String, dynamic> m, bool showName) {
    final kind = m['kind'];
    if (kind == 'system') {
      return Center(
        child: Container(
          margin: const EdgeInsets.symmetric(vertical: 8),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(color: Brand.violet.withOpacity(.08), borderRadius: BorderRadius.circular(12)),
          child: Text((m['body'] ?? '').toString(), style: const TextStyle(fontSize: 12.5, color: Colors.black54)),
        ),
      );
    }
    final mine = m['mine'] == true;
    final reactions = (m['reactions'] is Map ? m['reactions'] as Map : const {});
    final reply = m['replyTo'] as Map?;
    final fg = mine ? Colors.white : Colors.black87;
    Widget content;
    if (kind == 'call') {
      content = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.videocam_rounded, color: mine ? Colors.white : Brand.violet),
          const SizedBox(width: 8),
          Text(mine ? 'You started a call' : '${m['sender']?['name'] ?? 'Someone'} started a call',
              style: TextStyle(color: fg, fontWeight: FontWeight.w700)),
        ]),
        const SizedBox(height: 8),
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: mine ? Colors.white : Brand.sunset, foregroundColor: mine ? Brand.violet : Colors.white,
              visualDensity: VisualDensity.compact),
          onPressed: () => _joinCall(m),
          icon: const Icon(Icons.call_rounded, size: 18),
          label: const Text('Join call'),
        ),
      ]);
    } else {
      content = Text((m['body'] ?? '').toString(), style: TextStyle(color: fg, fontSize: 15.5, height: 1.3));
    }
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: GestureDetector(
        onLongPress: kind == 'text' ? () => _actions(m) : null,
        onDoubleTap: kind == 'text'
            ? () async {
                try {
                  _replace(await ChatService.react(widget.chatId, m['id'] as int, m['myReaction'] == '❤️' ? '' : '❤️'));
                } catch (_) {}
              }
            : null,
        child: Container(
          constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * .78),
          margin: EdgeInsets.only(top: showName ? 10 : 3, bottom: reactions.isEmpty ? 3 : 14),
          child: Stack(clipBehavior: Clip.none, children: [
            Container(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
              decoration: BoxDecoration(
                gradient: mine ? Brand.heroGradient : null,
                color: mine ? null : Colors.white,
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(18),
                  topRight: const Radius.circular(18),
                  bottomLeft: Radius.circular(mine ? 18 : 4),
                  bottomRight: Radius.circular(mine ? 4 : 18),
                ),
                boxShadow: [BoxShadow(color: Colors.black.withOpacity(.05), blurRadius: 6, offset: const Offset(0, 2))],
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                if (showName && !mine && _isCircle)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 2),
                    child: Text((m['sender']?['name'] ?? '').toString(),
                        style: const TextStyle(color: Brand.sunset, fontWeight: FontWeight.w800, fontSize: 12.5)),
                  ),
                if (reply != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.fromLTRB(8, 5, 8, 5),
                    decoration: BoxDecoration(
                      color: (mine ? Colors.white : Brand.violet).withOpacity(.12),
                      border: Border(left: BorderSide(color: mine ? Colors.white : Brand.violet, width: 3)),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text('${reply['sender'] ?? ''}: ${reply['body'] ?? ''}',
                        maxLines: 2, overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: fg.withOpacity(.85), fontSize: 13)),
                  ),
                content,
                const SizedBox(height: 3),
                Row(mainAxisSize: MainAxisSize.min, children: [
                  if (m['pinned'] == true) Icon(Icons.push_pin_rounded, size: 12, color: fg.withOpacity(.6)),
                  if (m['pinned'] == true) const SizedBox(width: 4),
                  Text(ChatFormat.clock(m['createdAt']?.toString()), style: TextStyle(color: fg.withOpacity(.6), fontSize: 11)),
                  if (mine) ...[
                    const SizedBox(width: 4),
                    Icon(m['read'] == true ? Icons.done_all_rounded : Icons.done_rounded,
                        size: 15, color: m['read'] == true ? Brand.mint : Colors.white70),
                  ],
                ]),
              ]),
            ),
            if (reactions.isNotEmpty)
              Positioned(
                bottom: -12,
                right: mine ? 8 : null,
                left: mine ? null : 8,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFEAE6FB)),
                  ),
                  child: Text(
                    reactions.entries.map((e) => e.value > 1 ? '${e.key}${e.value}' : e.key).join(' '),
                    style: const TextStyle(fontSize: 13),
                  ),
                ),
              ),
          ]),
        ),
      ),
    );
  }

  Widget _list() {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(_error!, textAlign: TextAlign.center),
          const SizedBox(height: 10),
          OutlinedButton(onPressed: _load, child: const Text('Try again')),
        ]),
      );
    }
    if (_messages.where((m) => m['kind'] != 'system').isEmpty) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text('🙏', style: TextStyle(fontSize: 48)),
          const SizedBox(height: 10),
          const Text('Start with a Vanakkam', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
          const SizedBox(height: 14),
          Wrap(spacing: 8, children: [
            for (final s in ['வணக்கம்! 🙏', 'Vanakkam! 👋', 'Free for a call?'])
              ActionChip(label: Text(s), onPressed: () => _send(s)),
          ]),
        ]),
      );
    }
    final items = _messages.reversed.toList();
    return ListView.builder(
      controller: _scroll,
      reverse: true,
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      itemCount: items.length,
      itemBuilder: (_, i) {
        final m = items[i];
        final older = i + 1 < items.length ? items[i + 1] : null;
        final showName = older == null || older['sender']?['id'] != m['sender']?['id'] || older['kind'] == 'system';
        return _bubble(m, showName);
      },
    );
  }

  Widget _composer() {
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(10, 6, 10, 8),
        color: Colors.white,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (_replyTo != null)
            Container(
              margin: const EdgeInsets.only(bottom: 6),
              padding: const EdgeInsets.fromLTRB(10, 6, 4, 6),
              decoration: BoxDecoration(color: Brand.violet.withOpacity(.08), borderRadius: BorderRadius.circular(12)),
              child: Row(children: [
                const Icon(Icons.reply_rounded, size: 18, color: Brand.violet),
                const SizedBox(width: 8),
                Expanded(
                  child: Text((_replyTo!['body'] ?? '').toString(), maxLines: 1, overflow: TextOverflow.ellipsis),
                ),
                IconButton(
                    visualDensity: VisualDensity.compact,
                    onPressed: () => setState(() => _replyTo = null),
                    icon: const Icon(Icons.close_rounded, size: 18)),
              ]),
            ),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Expanded(
              child: TextField(
                controller: _text,
                minLines: 1,
                maxLines: 5,
                maxLength: 4000,
                textCapitalization: TextCapitalization.sentences,
                onChanged: _onTyping,
                decoration: const InputDecoration(
                  hintText: 'Message',
                  counterText: '',
                  contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Material(
              shape: const CircleBorder(),
              clipBehavior: Clip.antiAlias,
              child: Ink(
                decoration: const BoxDecoration(gradient: Brand.warmGradient, shape: BoxShape.circle),
                child: IconButton(
                  tooltip: 'Send',
                  onPressed: _sending ? null : () => _send(),
                  icon: const Icon(Icons.send_rounded, color: Colors.white),
                ),
              ),
            ),
          ]),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final title = (_chat['title'] ?? widget.title).toString();
    final sub = _typing ??
        (_isCircle ? '${_chat['memberCount'] ?? ''} people' : ((_chat['other'] as Map?)?['email'] ?? '').toString());
    return Scaffold(
      backgroundColor: const Color(0xFFF6F4FF),
      appBar: AppBar(
        titleSpacing: 0,
        title: InkWell(
          onTap: _chat.isEmpty ? null : _info,
          child: Row(children: [
            CircleAvatar(
              radius: 18,
              backgroundColor: _isCircle ? Brand.sunset : Brand.violet,
              child: _isCircle
                  ? const Icon(Icons.diversity_3_rounded, color: Colors.white, size: 18)
                  : Text(ChatFormat.initials(title), style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w800)),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800)),
                if (sub.isNotEmpty)
                  Text(sub, maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 12, color: _typing != null ? Brand.sunset : Colors.black54)),
              ]),
            ),
          ]),
        ),
        actions: [
          IconButton(
            tooltip: _isCircle ? 'Call the Circle' : 'Video call',
            onPressed: _calling || _chat.isEmpty ? null : _call,
            icon: _calling
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                : const Icon(Icons.videocam_rounded, color: Brand.violet),
          ),
          IconButton(tooltip: 'Details', onPressed: _chat.isEmpty ? null : _info, icon: const Icon(Icons.info_outline_rounded)),
        ],
      ),
      body: Column(children: [
        _pinnedBar(),
        Expanded(child: KolamBackground(child: _list())),
        _composer(),
      ]),
    );
  }
}

class _ChatInfo extends StatefulWidget {
  final Map<String, dynamic> chat;
  final VoidCallback onChanged;
  final VoidCallback onLeft;
  const _ChatInfo({required this.chat, required this.onChanged, required this.onLeft});

  @override
  State<_ChatInfo> createState() => _ChatInfoState();
}

class _ChatInfoState extends State<_ChatInfo> {
  final _emails = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _emails.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    final emails = parseEmails(_emails.text);
    if (emails.isEmpty) return;
    setState(() => _busy = true);
    try {
      final r = await ChatService.addMembers(widget.chat['id'] as int, emails);
      _emails.clear();
      widget.onChanged();
      final missing = (r['notOnKalandurai'] is List ? r['notOnKalandurai'] as List : const []);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text(missing.isEmpty ? 'Added' : 'Not on Kalandurai yet: ${missing.join(', ')}')));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _leave() async {
    try {
      await ChatService.leave(widget.chat['id'] as int);
      widget.onLeft();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final circle = widget.chat['kind'] == 'circle';
    final admin = widget.chat['role'] == 'admin';
    final members = (widget.chat['members'] is List ? widget.chat['members'] as List : const []).cast<Map>();
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(20, 0, 20, 24), children: [
        Text((widget.chat['title'] ?? '').toString(), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        Text(circle ? 'Circle · ${members.length} people' : 'Chat', style: const TextStyle(color: Colors.black54)),
        const SizedBox(height: 12),
        for (final p in members)
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(
              backgroundColor: Brand.violet.withOpacity(.12),
              child: Text(ChatFormat.initials((p['name'] ?? '').toString()),
                  style: const TextStyle(color: Brand.violet, fontWeight: FontWeight.w800)),
            ),
            title: Text((p['name'] ?? '').toString()),
            subtitle: Text((p['email'] ?? '').toString()),
            trailing: p['role'] == 'admin' ? const Text('Admin', style: TextStyle(color: Brand.sunset)) : null,
          ),
        if (circle && admin) ...[
          const SizedBox(height: 8),
          Row(children: [
            Expanded(
              child: TextField(
                controller: _emails,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Add people by email', prefixIcon: Icon(Icons.person_add_alt_1_rounded)),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton(onPressed: _busy ? null : _add, child: const Text('Add')),
          ]),
        ],
        if (circle) ...[
          const SizedBox(height: 16),
          TextButton.icon(
            style: TextButton.styleFrom(foregroundColor: Brand.coral),
            onPressed: _leave,
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Leave Circle'),
          ),
        ],
      ]),
    );
  }
}
