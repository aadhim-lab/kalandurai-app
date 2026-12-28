import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kalandurai/screens/join_meeting_screen.dart';

void main() {
  testWidgets('Join screen asks for a meeting ID before joining', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: JoinMeetingScreen()));

    expect(find.text('Meeting ID'), findsOneWidget);
    await tester.tap(find.widgetWithText(ElevatedButton, 'Join Meeting'));
    await tester.pump();

    expect(find.text('Please enter a meeting ID'), findsOneWidget);
  });
}
