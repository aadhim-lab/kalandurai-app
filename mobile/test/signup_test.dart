import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kalandurai/screens/signup_screen.dart';

void main() {
  testWidgets('sign-up form accepts a normal email address', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: SignupScreen()));
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Asha');
    await tester.enterText(fields.at(1), 'Kumar');
    await tester.enterText(fields.at(2), 'asha.kumar@example.com');
    await tester.enterText(fields.at(3), 'Str0ngPassword!');
    await tester.tap(find.widgetWithText(ElevatedButton, 'Sign Up'));
    await tester.pump();
    expect(find.text('Please enter a valid email address'), findsNothing);
  });

}
