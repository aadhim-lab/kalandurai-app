import 'dart:convert';
import 'package:kalandurai_mobile/services/api_client.dart';

abstract class MeetingService {
  static Future<Map<String, dynamic>?> createMeeting(Map<String, dynamic> meetingData) async {
    try {
      final response = await ApiClient.post('/meetings', meetingData);

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {'success': true, 'meeting': data};
      } else {
        final errorData = jsonDecode(response.body);
        return {'success': false, 'error': errorData['message'] ?? 'Failed to create meeting'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Network error. Please try again.'};
    }
  }

  static Future<Map<String, dynamic>?> joinMeeting(String meetingId, String passcode) async {
    try {
      final response = await ApiClient.post('/meetings/join', {
        'meeting_id': meetingId,
        'passcode': passcode,
      });

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {'success': true, 'meeting': data};
      } else {
        final errorData = jsonDecode(response.body);
        return {'success': false, 'error': errorData['message'] ?? 'Failed to join meeting'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Network error. Please try again.'};
    }
  }

  static Future<Map<String, dynamic>?> getMeetingDetails(String meetingId) async {
    try {
      final response = await ApiClient.get('/meetings/$meetingId');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {'success': true, 'meeting': data};
      } else {
        final errorData = jsonDecode(response.body);
        return {'success': false, 'error': errorData['message'] ?? 'Failed to get meeting details'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Network error. Please try again.'};
    }
  }

  static Future<Map<String, dynamic>?> getUserMeetings() async {
    try {
      final response = await ApiClient.get('/meetings/user');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {'success': true, 'meetings': data};
      } else {
        final errorData = jsonDecode(response.body);
        return {'success': false, 'error': errorData['message'] ?? 'Failed to get user meetings'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Network error. Please try again.'};
    }
  }

  static Future<Map<String, dynamic>?> endMeeting(String meetingId) async {
    try {
      final response = await ApiClient.post('/meetings/$meetingId/end', {});

      if (response.statusCode == 200) {
        return {'success': true};
      } else {
        final errorData = jsonDecode(response.body);
        return {'success': false, 'error': errorData['message'] ?? 'Failed to end meeting'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Network error. Please try again.'};
    }
  }
}