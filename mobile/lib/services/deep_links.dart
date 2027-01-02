import 'dart:async';

import 'package:app_links/app_links.dart';
import 'package:flutter/foundation.dart';

/// Opens meeting links: kalandurai://join?meetingId=1234567890 (from the invite page) and
/// https://<server>/j/1234567890. The meeting waits in [pendingMeeting] until the home screen is showing,
/// so a link tapped before sign-in still opens after it. Hand-written.
class DeepLinks {
  static final ValueNotifier<String?> pendingMeeting = ValueNotifier<String?>(null);
  static StreamSubscription<Uri>? _sub;

  static void start() {
    if (kIsWeb || _sub != null) return;
    try {
      _sub = AppLinks().uriLinkStream.listen((uri) {
        final id = meetingIdFrom(uri);
        if (id != null) pendingMeeting.value = id;
      }, onError: (_) {});
    } catch (_) {
      // No link plugin on this platform (tests, desktop): links simply do nothing.
    }
  }

  static String? meetingIdFrom(Uri uri) {
    String raw = '';
    if (uri.scheme == 'kalandurai' && uri.host == 'join') {
      raw = uri.queryParameters['meetingId'] ?? '';
    } else if ((uri.scheme == 'https' || uri.scheme == 'http') &&
        uri.pathSegments.length == 2 &&
        uri.pathSegments.first == 'j') {
      raw = uri.pathSegments[1];
    }
    final id = raw.replaceAll(RegExp(r'\D'), '');
    return id.length >= 6 && id.length <= 12 ? id : null;
  }
}
