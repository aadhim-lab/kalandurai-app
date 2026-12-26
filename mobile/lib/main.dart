import 'package:flutter/material.dart';
import 'package:kalandurai_mobile/app.dart';
import 'package:kalandurai_mobile/services/api_client.dart';

void main() {
  // Initialize API client with base URL from environment
  final String baseUrl = String.fromEnvironment('API_BASE_URL',
      defaultValue: 'http://localhost:3000');
  ApiClient.initialize(baseUrl);
  
  runApp(const KalanduraiApp());
}
