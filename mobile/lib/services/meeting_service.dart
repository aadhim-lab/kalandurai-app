import 'dart:convert';

import 'package:flutter/material.dart' show TimeOfDay;
import 'package:kalandurai/services/api_client.dart';

/// Connection details the backend returns when a user may join a meeting.
///
/// The LiveKit access token is minted on the server. The app never holds the
/// LiveKit API key or secret.
class JoinInfo {
  final String meetingId;
  final String token;
  final String url;

  const JoinInfo({required this.meetingId, required this.token, required this.url});
}

/// Meeting operations against the Kalandurai backend (see openapi.yaml).
class MeetingService {
  /// LiveKit server used when the backend does not send one with the token.
  static const String defaultLiveKitUrl =
      String.fromEnvironment('LIVEKIT_URL', defaultValue: 'wss://livekit.intelliaadhi.io');

  static Map<String, dynamic> _decode(String body) {
    final decoded = jsonDecode(body);
    return decoded is Map<String, dynamic> ? decoded : <String, dynamic>{'data': decoded};
  }

  /// POST /api/meetings
  static Future<Map<String, dynamic>?> createMeeting({
    required String meetingTitle,
    DateTime? scheduledDate,
    TimeOfDay? scheduledTime,
    bool isScheduled = false,
    String passcode = '',
  }) async {
    try {
      DateTime? startsAt;
      if (isScheduled && scheduledDate != null) {
        startsAt = DateTime(
          scheduledDate.year,
          scheduledDate.month,
          scheduledDate.day,
          scheduledTime?.hour ?? 0,
          scheduledTime?.minute ?? 0,
        );
      }
      final response = await ApiClient.post('/api/meetings', {
        'title': meetingTitle,
        'isScheduled': isScheduled,
        if (startsAt != null) 'scheduledAt': startsAt.toUtc().toIso8601String(),
        if (passcode.isNotEmpty) 'passcode': passcode,
      });
      if (response.statusCode == 201 || response.statusCode == 200) {
        return _decode(response.body);
      }
      final err = _decode(response.body);
      return {'error': (err['message'] ?? 'Could not create the meeting (${response.statusCode}).').toString()};
    } catch (e) {
      return {'error': 'Could not reach the server: $e'};
    }
  }

  /// POST /api/meetings/join. Returns the LiveKit token and server URL.
  static Future<JoinInfo> joinMeeting({
    required String meetingId,
    String passcode = '',
  }) async {
    final response = await ApiClient.post('/api/meetings/join', {
      'meetingId': meetingId,
      'meeting_id': meetingId,
      'passcode': passcode,
    });
    if (response.statusCode != 200) {
      throw Exception(response.statusCode == 401
          ? 'Wrong meeting ID or passcode.'
          : 'Could not join the meeting (${response.statusCode}).');
    }
    final data = _decode(response.body);
    final token = (data['token'] ?? '').toString();
    if (token.isEmpty) {
      throw Exception('The server did not return a meeting token.');
    }
    final url = (data['url'] ?? '').toString();
    return JoinInfo(
      meetingId: (data['meetingId'] ?? meetingId).toString(),
      token: token,
      url: url.isEmpty ? defaultLiveKitUrl : url,
    );
  }

  /// GET /api/meetings/{id}
  static Future<Map<String, dynamic>?> getMeetingDetails({required String meetingId}) async {
    try {
      final response = await ApiClient.get('/api/meetings/$meetingId');
      if (response.statusCode == 200) return _decode(response.body);
      return null;
    } catch (_) {
      return null;
    }
  }

  /// GET /api/meetings: the meetings this user hosts, newest first.
  static Future<List<Map<String, dynamic>>> listMyMeetings() async {
    final response = await ApiClient.get('/api/meetings');
    if (response.statusCode != 200) {
      throw Exception(response.statusCode == 401
          ? 'Please sign in again.'
          : 'Could not load your meetings (${response.statusCode}).');
    }
    final decoded = jsonDecode(response.body);
    if (decoded is! List) return const [];
    return decoded.whereType<Map<String, dynamic>>().toList();
  }

  /// POST /api/meetings/{id}/invite. Adds people who already use Kalandurai; returns the emails that have
  /// no account yet in `notOnKalandurai`, so the app can send them the link instead.
  static Future<Map<String, dynamic>> addPeople({required String meetingId, required List<String> emails}) async {
    final response = await ApiClient.post('/api/meetings/$meetingId/invite', {'emails': emails});
    final data = _decode(response.body);
    if (response.statusCode != 200) {
      throw Exception((data['message'] ?? 'Could not add people (${response.statusCode}).').toString());
    }
    return data;
  }

  /// GET /api/meetings/{id}/people: the host and the people added to the meeting.
  static Future<Map<String, dynamic>> people(String meetingId) async {
    final response = await ApiClient.get('/api/meetings/$meetingId/people');
    final data = _decode(response.body);
    if (response.statusCode != 200) {
      throw Exception((data['message'] ?? 'Could not load people (${response.statusCode}).').toString());
    }
    return data;
  }

  /// DELETE /api/meetings/{id}/people/{email}. Host only.
  static Future<void> removePerson(String meetingId, String email) async {
    final response = await ApiClient.delete('/api/meetings/$meetingId/people/${Uri.encodeComponent(email)}');
    if (response.statusCode != 200 && response.statusCode != 204) {
      throw Exception((_decode(response.body)['message'] ?? 'Could not remove (${response.statusCode}).').toString());
    }
  }
}
