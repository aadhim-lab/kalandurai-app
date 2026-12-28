import 'package:flutter_test/flutter_test.dart';
import 'package:kalandurai/utils/validators.dart';

void main() {
  test('accepts ordinary email addresses', () {
    for (final e in ['a@b.co', 'first.last+tag@example.com', 'user@mail.example.in', ' spaced@example.com ']) {
      expect(Validators.isValidEmail(e), isTrue, reason: e);
    }
  });
  test('rejects malformed email addresses', () {
    for (final e in ['', 'plain', 'a@b', 'a b@c.com', '@example.com', 'a@@b.com']) {
      expect(Validators.isValidEmail(e), isFalse, reason: e);
    }
  });
}
