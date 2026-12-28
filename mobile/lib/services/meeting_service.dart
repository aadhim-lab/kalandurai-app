import 'dart:convert';
import 'package:http/http.dart' as http;

/// Service class for meeting-related operations

class MeetingService {
  static const String _baseUrl = 'http://localhost:3000/api'; // TODO: Replace with actual backend URL

  /// Creates a new meeting
  static Future<Map<String, dynamic>?> createMeeting({
    required String meetingTitle,
    DateTime? scheduledDate,
    TimeOfDay? scheduledTime,
    bool isScheduled = false,
  }) async {
    try {
      final url = Uri.parse('$_baseUrl/meetings');
      
      final body = {
        'title': meetingTitle,
        'scheduledDate': scheduledDate?.toIso8601String(),
        'scheduledTime': scheduledTime?.format(null),
        'isScheduled': isScheduled,
      };

      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      );

      if (response.statusCode == 201) {
        return jsonDecode(response.body);
      } else {
        return {'error': 'Failed to create meeting: ${response.body}'};
      }
    } catch (e) {
      return {'error': 'Error creating meeting: $e'};
    }
  }

  /// Joins an existing meeting
  static Future<Map<String, dynamic>?> joinMeeting({
    required String meetingId,
    required String passcode,
  }) async {
    try {
      final url = Uri.parse('$_baseUrl/meetings/$meetingId/join');
      
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'passcode': passcode}),
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        return {'error': 'Failed to join meeting: ${response.body}'};
      }
    } catch (e) {
      return {'error': 'Error joining meeting: $e'};
    }
  }

  /// Gets meeting details
  static Future<Map<String, dynamic>?> getMeetingDetails({
    required String meetingId,
  }) async {
    try {
      final url = Uri.parse('$_baseUrl/meetings/$meetingId');
      
      final response = await http.get(url);

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        return {'error': 'Failed to get meeting details: ${response.body}'};
      }
    } catch (e) {
      return {'error': 'Error getting meeting details: $e'};
    }
  }
}