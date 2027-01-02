import 'dart:async';
import 'dart:convert';

import 'package:kalandurai/services/api_client.dart';
import 'package:kalandurai/services/token_service.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

/// Chat operations against the Kalandurai server (/api/chats) and live updates over /ws. Hand-written.
class ChatService {
  static dynamic _decode(String body) {
    try {
      return jsonDecode(body);
    } catch (_) {
      return <String, dynamic>{};
    }
  }

  static Exception _error(dynamic data, String fallback) =>
      Exception(data is Map && data['message'] != null ? data['message'].toString() : fallback);

  static Future<List<Map<String, dynamic>>> listChats() async {
    final r = await ApiClient.get('/api/chats');
    final data = _decode(r.body);
    if (r.statusCode != 200) throw _error(data, 'Could not load your chats (${r.statusCode}).');
    return data is List ? data.whereType<Map<String, dynamic>>().toList() : const [];
  }

  /// One email and no title starts (or reopens) a one-to-one chat; a title starts a Circle.
  static Future<Map<String, dynamic>> startChat(List<String> emails, {String title = ''}) async {
    final r = await ApiClient.post('/api/chats', {'emails': emails, if (title.isNotEmpty) 'title': title});
    final data = _decode(r.body);
    if (r.statusCode != 201) throw _error(data, 'Could not start the chat (${r.statusCode}).');
    return data as Map<String, dynamic>;
  }

  static Future<Map<String, dynamic>> chat(int id) async {
    final r = await ApiClient.get('/api/chats/$id');
    final data = _decode(r.body);
    if (r.statusCode != 200) throw _error(data, 'Could not open the chat (${r.statusCode}).');
    return data as Map<String, dynamic>;
  }

  static Future<List<Map<String, dynamic>>> messages(int id, {int? before}) async {
    final r = await ApiClient.get('/api/chats/$id/messages?limit=80${before != null ? '&before=$before' : ''}');
    final data = _decode(r.body);
    if (r.statusCode != 200) throw _error(data, 'Could not load messages (${r.statusCode}).');
    return data is List ? data.whereType<Map<String, dynamic>>().toList() : const [];
  }

  static Future<Map<String, dynamic>> send(int id, String body, {int? replyTo}) async {
    final r = await ApiClient.post('/api/chats/$id/messages', {'body': body, if (replyTo != null) 'replyTo': replyTo});
    final data = _decode(r.body);
    if (r.statusCode != 201) throw _error(data, 'Message not sent (${r.statusCode}).');
    return data as Map<String, dynamic>;
  }

  static Future<void> markRead(int id) async {
    try {
      await ApiClient.post('/api/chats/$id/read', {});
    } catch (_) {}
  }

  static Future<Map<String, dynamic>> react(int chatId, int messageId, String emoji) async {
    final r = await ApiClient.post('/api/chats/$chatId/messages/$messageId/react', {'emoji': emoji});
    final data = _decode(r.body);
    if (r.statusCode != 200) throw _error(data, 'Could not react (${r.statusCode}).');
    return data as Map<String, dynamic>;
  }

  static Future<Map<String, dynamic>> pin(int chatId, int messageId, bool pinned) async {
    final r = await ApiClient.post('/api/chats/$chatId/messages/$messageId/pin', {'pinned': pinned});
    final data = _decode(r.body);
    if (r.statusCode != 200) throw _error(data, 'Could not pin (${r.statusCode}).');
    return data as Map<String, dynamic>;
  }

  static Future<Map<String, dynamic>> addMembers(int chatId, List<String> emails) async {
    final r = await ApiClient.post('/api/chats/$chatId/members', {'emails': emails});
    final data = _decode(r.body);
    if (r.statusCode != 200) throw _error(data, 'Could not add people (${r.statusCode}).');
    return data as Map<String, dynamic>;
  }

  static Future<void> leave(int chatId) async {
    final r = await ApiClient.delete('/api/chats/$chatId/members/me');
    if (r.statusCode != 204) throw _error(_decode(r.body), 'Could not leave (${r.statusCode}).');
  }

  /// Starts a call for everyone in the chat. Returns the meeting.
  static Future<Map<String, dynamic>> call(int chatId) async {
    final r = await ApiClient.post('/api/chats/$chatId/call', {});
    final data = _decode(r.body);
    if (r.statusCode != 201) throw _error(data, 'Could not start the call (${r.statusCode}).');
    return (data as Map<String, dynamic>)['meeting'] as Map<String, dynamic>;
  }
}

/// One live connection for the whole app. Reconnects with a growing delay when the network drops.
class ChatLive {
  static final StreamController<Map<String, dynamic>> _events = StreamController.broadcast();
  static Stream<Map<String, dynamic>> get events => _events.stream;
  static WebSocketChannel? _channel;
  static Timer? _retry;
  static int _attempt = 0;
  static bool _wanted = false;

  static Uri wsUri(String baseUrl) {
    final base = Uri.parse(baseUrl);
    return base.replace(scheme: base.scheme == 'https' ? 'wss' : 'ws', path: '/ws', query: null);
  }

  static Future<void> connect() async {
    _wanted = true;
    if (_channel != null || ApiClient.baseUrl.isEmpty) return;
    final token = await TokenService.getToken();
    if (token == null || token.isEmpty) return;
    try {
      final ch = WebSocketChannel.connect(wsUri(ApiClient.baseUrl));
      _channel = ch;
      await ch.ready;
      ch.sink.add(jsonEncode({'type': 'auth', 'token': token}));
      ch.stream.listen((raw) {
        final data = jsonDecode(raw.toString());
        if (data is Map<String, dynamic>) {
          if (data['type'] == 'ready') _attempt = 0;
          _events.add(data);
        }
      }, onDone: _dropped, onError: (_) => _dropped(), cancelOnError: true);
    } catch (_) {
      _dropped();
    }
  }

  static void _dropped() {
    _channel = null;
    if (!_wanted) return;
    _retry?.cancel();
    _attempt = (_attempt + 1).clamp(1, 6);
    _retry = Timer(Duration(seconds: 1 << _attempt), connect);
    _events.add({'type': 'offline'});
  }

  static void typing(int chatId) {
    try {
      _channel?.sink.add(jsonEncode({'type': 'typing', 'chatId': chatId}));
    } catch (_) {}
  }

  static void disconnect() {
    _wanted = false;
    _retry?.cancel();
    _channel?.sink.close();
    _channel = null;
  }
}
