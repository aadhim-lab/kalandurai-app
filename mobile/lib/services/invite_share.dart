import 'package:share_plus/share_plus.dart';

/// Builds and shares a meeting invitation (link, ID and, only when the sender knows it, the passcode).
/// Hand-written: the generated app had no way to send a meeting to anyone.
class InviteShare {
  static const String publicUrl =
      String.fromEnvironment('PUBLIC_URL', defaultValue: 'https://kalandurai-api.intelliaadhi.io');

  static String linkFor(String meetingId, [String? link]) =>
      (link != null && link.isNotEmpty) ? link : '$publicUrl/j/$meetingId';

  static String spacedId(String id) =>
      id.length == 10 ? '${id.substring(0, 3)} ${id.substring(3, 6)} ${id.substring(6)}' : id;

  static String text({required String meetingId, String title = '', String? link, String passcode = ''}) {
    final b = StringBuffer();
    b.writeln(title.isEmpty ? 'Join me on Kalandurai' : 'Join "$title" on Kalandurai');
    b.writeln(linkFor(meetingId, link));
    b.writeln('Meeting ID: ${spacedId(meetingId)}');
    if (passcode.isNotEmpty) b.writeln('Passcode: $passcode');
    return b.toString().trim();
  }

  static Future<void> share({required String meetingId, String title = '', String? link, String passcode = ''}) {
    return SharePlus.instance.share(ShareParams(
      text: text(meetingId: meetingId, title: title, link: link, passcode: passcode),
      subject: title.isEmpty ? 'Kalandurai meeting' : title,
    ));
  }
}
