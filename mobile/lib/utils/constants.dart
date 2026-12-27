import 'package:flutter/material.dart';

/// Application constants and configuration values

class AppConstants {
  // API Configuration
  static const String baseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://localhost:3000');
  
  // Meeting Configuration
  static const int maxParticipants = 50;
  static const Duration meetingTimeout = Duration(minutes: 30);
  static const Duration reconnectTimeout = Duration(seconds: 10);
  
  // UI Configuration
  static const Color primaryColor = Colors.blue;
  static const Color secondaryColor = Colors.grey;
  static const double borderRadius = 12.0;
  static const double elevation = 4.0;
  
  // Validation Messages
  static const String emailValidationError = 'Please enter a valid email address';
  static const String passwordValidationError = 'Password must be at least 6 characters';
  static const String meetingIdValidationError = 'Meeting ID cannot be empty';
  static const String nameValidationError = 'Name cannot be empty';
  
  // Meeting Status
  static const String meetingStatusScheduled = 'scheduled';
  static const String meetingStatusLive = 'live';
  static const String meetingStatusCompleted = 'completed';
  
  // Notification IDs
  static const int meetingReminderNotificationId = 1001;
  static const int systemNotificationId = 1002;
}