import 'package:flutter_test/flutter_test.dart';
import 'package:kalandurai/screens/meeting_people_screen.dart';
import 'package:kalandurai/services/deep_links.dart';
import 'package:kalandurai/services/invite_share.dart';

void main() {
  test('typed emails are split, lower-cased and de-duplicated', () {
    expect(parseEmails('Asha@Example.com, ravi@example.com;\nasha@example.com  mani@x.in'),
        ['asha@example.com', 'ravi@example.com', 'mani@x.in']);
  });

  test('meeting links open the right meeting', () {
    expect(DeepLinks.meetingIdFrom(Uri.parse('kalandurai://join?meetingId=1234567890')), '1234567890');
    expect(DeepLinks.meetingIdFrom(Uri.parse('https://kalandurai-api.intelliaadhi.io/j/1234567890')), '1234567890');
    expect(DeepLinks.meetingIdFrom(Uri.parse('https://example.com/other/123')), isNull);
    expect(DeepLinks.meetingIdFrom(Uri.parse('kalandurai://join?meetingId=abc')), isNull);
  });

  test('the invite has the link and ID, and the passcode only when given', () {
    final withoutCode = InviteShare.text(meetingId: '1234567890', title: 'Family call');
    expect(withoutCode, contains('https://kalandurai-api.intelliaadhi.io/j/1234567890'));
    expect(withoutCode, contains('123 456 7890'));
    expect(withoutCode, isNot(contains('Passcode')));
    expect(InviteShare.text(meetingId: '1234567890', passcode: '4321'), contains('Passcode: 4321'));
  });
}
