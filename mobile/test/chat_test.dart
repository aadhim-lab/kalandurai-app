import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kalandurai/screens/new_chat_screen.dart';
import 'package:kalandurai/services/chat_format.dart';
import 'package:kalandurai/services/chat_service.dart';

void main() {
  test('live chat connects to /ws over wss for an https server', () {
    expect(ChatLive.wsUri('https://kalandurai-api.intelliaadhi.io').toString(), 'wss://kalandurai-api.intelliaadhi.io/ws');
    expect(ChatLive.wsUri('http://localhost:3000').toString(), 'ws://localhost:3000/ws');
  });

  test('initials and Tamil greetings', () {
    expect(ChatFormat.initials('Asha Kumar'), 'AK');
    expect(ChatFormat.initials('ravi'), 'R');
    expect(ChatFormat.greeting(DateTime(2027, 1, 2, 8)), contains('காலை'));
    expect(ChatFormat.greeting(DateTime(2027, 1, 2, 20)), contains('மாலை'));
  });

  testWidgets('a Circle needs a name and a one-to-one chat takes one email', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: NewChatScreen()));
    await tester.enterText(find.byKey(const ValueKey('emails')), 'a@example.com, b@example.com');
    await tester.tap(find.text('Start chat'));
    await tester.pump();
    expect(find.textContaining('turn on Circle'), findsOneWidget);
    await tester.tap(find.text('Circle'));
    await tester.pumpAndSettle();
    expect(find.text('Circle name'), findsOneWidget);
    await tester.tap(find.text('Create Circle'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1)); // the earlier message slides away first
    expect(find.text('Give your Circle a name.'), findsOneWidget);
  });
}
