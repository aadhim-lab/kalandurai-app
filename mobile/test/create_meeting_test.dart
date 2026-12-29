import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kalandurai/screens/create_meeting_screen.dart';

void main() {
  testWidgets('a meeting for now needs only a title, and offers a passcode', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: CreateMeetingScreen()));
    expect(find.text('Passcode (optional)'), findsOneWidget);
    expect(find.text('Date'), findsNothing);
    await tester.enterText(find.byType(TextFormField).first, 'Family call');
    await tester.tap(find.text('Create meeting'));
    await tester.pump();
    expect(find.text('Please select a date'), findsNothing);
    expect(find.text('Please enter a meeting title'), findsNothing);
  });

  testWidgets('a scheduled meeting asks for a date and time', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: CreateMeetingScreen()));
    await tester.enterText(find.byType(TextFormField).first, 'Review');
    await tester.tap(find.byType(Switch));
    await tester.pump();
    await tester.tap(find.text('Schedule meeting'));
    await tester.pump();
    expect(find.text('Please select a date'), findsOneWidget);
    expect(find.text('Please select a time'), findsOneWidget);
  });
}
