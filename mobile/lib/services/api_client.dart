import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:kalandurai_mobile/services/token_service.dart';

abstract class ApiClient {
  static String baseUrl = '';
  static final Map<String, String> _headers = {'Content-Type': 'application/json'};

  static void initialize(String url) {
    baseUrl = url;
  }

  static Future<http.Response> get(String endpoint, {Map<String, String>? headers}) async {
    final token = await TokenService.getToken();
    _headers['Authorization'] = 'Bearer $token';
    
    if (headers != null) {
      _headers.addAll(headers);
    }

    try {
      final response = await http.get(
        Uri.parse('$baseUrl$endpoint'),
        headers: _headers,
      );
      return response;
    } catch (e) {
      rethrow;
    }
  }

  static Future<http.Response> post(String endpoint, dynamic body, {Map<String, String>? headers}) async {
    final token = await TokenService.getToken();
    _headers['Authorization'] = 'Bearer $token';
    
    if (headers != null) {
      _headers.addAll(headers);
    }

    try {
      final response = await http.post(
        Uri.parse('$baseUrl$endpoint'),
        headers: _headers,
        body: jsonEncode(body),
      );
      return response;
    } catch (e) {
      rethrow;
    }
  }

  static Future<http.Response> put(String endpoint, dynamic body, {Map<String, String>? headers}) async {
    final token = await TokenService.getToken();
    _headers['Authorization'] = 'Bearer $token';
    
    if (headers != null) {
      _headers.addAll(headers);
    }

    try {
      final response = await http.put(
        Uri.parse('$baseUrl$endpoint'),
        headers: _headers,
        body: jsonEncode(body),
      );
      return response;
    } catch (e) {
      rethrow;
    }
  }

  static Future<http.Response> delete(String endpoint, {Map<String, String>? headers}) async {
    final token = await TokenService.getToken();
    _headers['Authorization'] = 'Bearer $token';
    
    if (headers != null) {
      _headers.addAll(headers);
    }

    try {
      final response = await http.delete(
        Uri.parse('$baseUrl$endpoint'),
        headers: _headers,
      );
      return response;
    } catch (e) {
      rethrow;
    }
  }
}