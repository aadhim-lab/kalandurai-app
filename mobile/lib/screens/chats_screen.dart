import 'dart:async';

import 'package:flutter/material.dart';
import 'package:kalandurai/screens/chat_screen.dart';
import 'package:kalandurai/screens/new_chat_screen.dart';
import 'package:kalandurai/services/chat_format.dart';
import 'package:kalandurai/services/chat_service.dart';
import 'package:kalandurai/theme.dart';

/// "Thinnai": the front porch where conversations happen. Chats and Circles, newest first,
/// with unread counts, updated live. Hand-written.
class ChatsScreen extends StatefulWidget {
  const ChatsScreen({Key? key}) : super(key: key);

  @override
  State<ChatsScreen> createState() => _ChatsScreenState();
}

class _ChatsScreenState extends State<ChatsScreen> {
  List<Map<String, dynamic>> _chats = const [];
  bool _loading = true;
  String? _error;
  String _filter = 'all';
  StreamSubscription<Map<String, dynamic>>? _live;
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    _load();
    _live = ChatLive.events.listen((e) {
      if (e['type'] == 'message' || e['type'] == 'chat' || e['type'] == 'read' || e['type'] == 'ready') {
        _debounce?.cancel();
        _debounce = Timer(const Duration(milliseconds: 300), _load);
      }
    });
  }

  @override
  void dispose() {
    _live?.cancel();
    _debounce?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final list = await ChatService.listChats();
      if (!mounted) return;
      setState(() {
        _chats = list;
        _error = null;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _open(Map<String, dynamic> chat) async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => ChatScreen(chatId: chat['id'] as int, title: chat['title'].toString())));
    _load();
  }

  Future<void> _newChat() async {
    final chat = await Navigator.push<Map<String, dynamic>>(context, MaterialPageRoute(builder: (_) => const NewChatScreen()));
    if (chat != null && mounted) {
      _load();
      _open(chat);
    }
  }

  List<Map<String, dynamic>> get _visible {
    if (_filter == 'unread') return _chats.where((c) => (c['unread'] ?? 0) as int > 0).toList();
    if (_filter == 'circles') return _chats.where((c) => c['kind'] == 'circle').toList();
    return _chats;
  }

  Widget _header() {
    final top = MediaQuery.of(context).padding.top;
    final unread = _chats.fold<int>(0, (n, c) => n + ((c['unread'] ?? 0) as int));
    return Container(
      padding: EdgeInsets.fromLTRB(20, top + 16, 20, 18),
      decoration: const BoxDecoration(
        gradient: Brand.heroGradient,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(28)),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const BrandMark(size: 32),
          const SizedBox(width: 10),
          const Text('Thinnai', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
          const Spacer(),
          if (unread > 0)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(gradient: Brand.warmGradient, borderRadius: BorderRadius.circular(20)),
              child: Text('$unread new', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
            ),
        ]),
        const SizedBox(height: 14),
        Text(ChatFormat.greeting(), style: TextStyle(color: Colors.white.withOpacity(.85), fontSize: 14)),
        const SizedBox(height: 14),
        Row(children: [
          _chip('all', 'All'),
          _chip('unread', 'Unread'),
          _chip('circles', 'Circles'),
        ]),
      ]),
    );
  }

  Widget _chip(String value, String label) {
    final on = _filter == value;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: on,
        onSelected: (_) => setState(() => _filter = value),
        labelStyle: TextStyle(color: on ? Brand.violet : Colors.white, fontWeight: FontWeight.w700),
        selectedColor: Colors.white,
        backgroundColor: Colors.white.withOpacity(.14),
        side: BorderSide.none,
        showCheckmark: false,
      ),
    );
  }

  Widget _tile(Map<String, dynamic> c) {
    final circle = c['kind'] == 'circle';
    final unread = (c['unread'] ?? 0) as int;
    final title = (c['title'] ?? '').toString();
    return InkWell(
      onTap: () => _open(c),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
        child: Row(children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              gradient: circle ? Brand.warmGradient : Brand.heroGradient,
              borderRadius: BorderRadius.circular(circle ? 18 : 26),
            ),
            alignment: Alignment.center,
            child: circle
                ? const Icon(Icons.diversity_3_rounded, color: Colors.white)
                : Text(ChatFormat.initials(title),
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 17)),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(
                  child: Text(title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 16, fontWeight: unread > 0 ? FontWeight.w800 : FontWeight.w700)),
                ),
                Text(ChatFormat.time(c['lastMessageAt']?.toString()),
                    style: TextStyle(fontSize: 12, color: unread > 0 ? Brand.sunset : Colors.black45)),
              ]),
              const SizedBox(height: 3),
              Row(children: [
                Expanded(
                  child: Text(
                    (c['lastMessage'] ?? '').toString().isEmpty
                        ? (circle ? '${c['memberCount']} people' : 'Say Vanakkam 👋')
                        : c['lastMessage'].toString(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: unread > 0 ? Colors.black87 : Colors.black54),
                  ),
                ),
                if (unread > 0)
                  Container(
                    margin: const EdgeInsets.only(left: 8),
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(color: Brand.sunset, borderRadius: BorderRadius.circular(12)),
                    child: Text('$unread', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
                  ),
              ]),
            ]),
          ),
        ]),
      ),
    );
  }

  Widget _body() {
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
    final list = _visible;
    if (list.isEmpty) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(32, 48, 32, 32),
        child: Column(children: [
          Icon(Icons.forum_rounded, size: 60, color: Brand.violet.withOpacity(.3)),
          const SizedBox(height: 12),
          Text(_chats.isEmpty ? 'Your Thinnai is quiet' : 'Nothing here',
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          const Text('Start a chat with anyone on Kalandurai by email, or make a Circle for family and friends.',
              textAlign: TextAlign.center, style: TextStyle(color: Colors.black54, height: 1.4)),
        ]),
      );
    }
    return Column(children: list.map(_tile).toList());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'new-chat',
        onPressed: _newChat,
        backgroundColor: Brand.sunset,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.edit_rounded),
        label: const Text('New chat'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(padding: EdgeInsets.zero, children: [_header(), const SizedBox(height: 8), _body(), const SizedBox(height: 90)]),
      ),
    );
  }
}
