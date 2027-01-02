import 'package:flutter/material.dart';
import 'package:kalandurai_mobile/app.dart';
import 'package:kalandurai_mobile/services/api_client.dart';
import 'package:kalandurai_mobile/services/deep_links.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Initialize API client with base URL from environment
  // Must be const: String.fromEnvironment is only read at compile time in a const context.
  const String baseUrl = String.fromEnvironment('API_BASE_URL',
      defaultValue: 'http://localhost:3000');
  ApiClient.initialize(baseUrl);
  DeepLinks.start();
  
  runApp(const KalanduraiApp());
}
