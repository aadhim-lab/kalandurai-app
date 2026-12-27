import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:kalandurai_mobile/models/meeting.dart';

/// Service for handling meeting-related operations

class MeetingService {
  static const String _baseUrl = String.fromEnvironment('BACKEND_URL', defaultValue: 'http://localhost:3000');

  /// Fetches a meeting by its ID
  static Future<Meeting?> getMeetingById(String meetingId) async {
    try {
      final response = await http.get(
        Uri.parse('$_baseUrl/meetings/$meetingId'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        return Meeting.fromJson(data);
      } else {
        return null;
      }
    } catch (e) {
      print('Error fetching meeting: $e');
      return null;
    }
  }

  /// Gets a LiveKit token for joining a meeting
  static Future<String?> getLiveKitToken({
    required String meetingId,
    required String userId,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$_baseUrl/meetings/$meetingId/token'),
        headers: {
          'Content-Type': 'application/json',
        },
        body: jsonEncode({
          'userId': userId,
        }),
      );

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        return data['token'];
      } else {
        return null;
      }
    } catch (e) {
      print('Error fetching LiveKit token: $e');
      return null;
    }
  }
}
