import 'dart:convert';
import 'package:kalandurai_mobile/services/api_client.dart';
import 'package:kalandurai_mobile/services/token_service.dart';
import 'package:kalandurai_mobile/utils/validators.dart';

abstract class AuthService {
  static Future<Map<String, dynamic>?> login(String email, String password) async {
    try {
      final response = await ApiClient.post('/auth/login', {
        'email': email,
        'password': password,
      });

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final token = data['token'];
        
        // Store the token securely
        await TokenService.saveToken(token);
        
        return data;
      } else {
        final errorData = jsonDecode(response.body);
        return {'error': errorData['message'] ?? 'Login failed'};
      }
    } catch (e) {
      return {'error': 'Network error. Please try again.'};
    }
  }

  static Future<Map<String, dynamic>?> signup({required String email, required String password, String firstName = '', String lastName = ''}) async {
    // Validate inputs
    if (!Validators.isValidEmail(email)) {
      return {'error': 'Please enter a valid email address'};
    }
    
    if (!Validators.isValidPassword(password)) {
      return {'error': 'Password must be at least 8 characters long'};
    }
    
    try {
      final response = await ApiClient.post('/auth/register', {
        'email': email,
        'password': password,
        'first_name': firstName,
        'last_name': lastName,
      });

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        final token = data['token'];
        
        // Store the token securely
        await TokenService.saveToken(token);
        
        return data;
      } else {
        final errorData = jsonDecode(response.body);
        return {'error': errorData['message'] ?? 'Registration failed'};
      }
    } catch (e) {
      return {'error': 'Network error. Please try again.'};
    }
  }

  static Future<void> logout() async {
    // Clear the token from secure storage
    await TokenService.clearToken();
  }

  static Future<bool> isAuthenticated() async {
    final token = await TokenService.getToken();
    return token != null && token.isNotEmpty;
  }
}