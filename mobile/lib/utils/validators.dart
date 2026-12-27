import 'package:flutter/material.dart';

/// Form validation utilities for Kalandurai mobile app

class Validators {
  /// Validates email format
  static String? validateEmail(String? value) {
    if (value == null || value.isEmpty) {
      return 'Email is required';
    }
    
    final emailRegex = RegExp(
        r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\/[a-zA-Z]{2,}$');
    if (!emailRegex.hasMatch(value)) {
      return 'Please enter a valid email address';
    }
    
    return null;
  }

  /// Validates password strength
  static String? validatePassword(String? value) {
    if (value == null || value.isEmpty) {
      return 'Password is required';
    }
    
    if (value.length < 6) {
      return 'Password must be at least 6 characters';
    }
    
    return null;
  }

  /// Validates meeting ID
  static String? validateMeetingId(String? value) {
    if (value == null || value.isEmpty) {
      return 'Meeting ID is required';
    }
    
    // Meeting ID should be alphanumeric and at least 6 characters
    final idRegex = RegExp(r'^[a-zA-Z0-9]{6,}$');
    if (!idRegex.hasMatch(value)) {
      return 'Meeting ID must be at least 6 alphanumeric characters';
    }
    
    return null;
  }

  /// Validates name
  static String? validateName(String? value) {
    if (value == null || value.isEmpty) {
      return 'Name is required';
    }
    
    if (value.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    
    return null;
  }

  /// Validates meeting title
  static String? validateMeetingTitle(String? value) {
    if (value == null || value.isEmpty) {
      return 'Meeting title is required';
    }
    
    if (value.trim().length < 3) {
      return 'Meeting title must be at least 3 characters';
    }
    
    return null;
  }

  /// Validates meeting date and time
  static String? validateMeetingDateTime(DateTime? value) {
    if (value == null) {
      return 'Meeting date and time is required';
    }
    
    // Check if the date is in the future
    if (value.isBefore(DateTime.now())) {
      return 'Meeting date and time must be in the future';
    }
    
    return null;
  }
}