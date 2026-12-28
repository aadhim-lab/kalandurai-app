class Validators {
  static bool isValidEmail(String email) {
    // Same rule as the server: something@something.something, no spaces. Keyboards often add a trailing space.
    return RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email.trim());
  }

  static bool isValidPassword(String password) {
    // Password must be at least 8 characters long
    return password.length >= 8;
  }
}
