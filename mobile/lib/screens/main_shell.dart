import 'package:flutter/material.dart';
import 'package:kalandurai/screens/chats_screen.dart';
import 'package:kalandurai/screens/home_screen.dart';
import 'package:kalandurai/services/chat_service.dart';
import 'package:kalandurai/theme.dart';

/// The signed-in app: Thinnai (chats) and Meetings, with the live chat connection open. Hand-written.
class MainShell extends StatefulWidget {
  final int initialTab;
  const MainShell({Key? key, this.initialTab = 0}) : super(key: key);

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> with WidgetsBindingObserver {
  late int _tab = widget.initialTab;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    ChatLive.connect();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    ChatLive.disconnect();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) ChatLive.connect();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _tab, children: const [ChatsScreen(), HomeScreen()]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        indicatorColor: Brand.violet.withOpacity(.14),
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: const [
          NavigationDestination(
              icon: Icon(Icons.forum_outlined), selectedIcon: Icon(Icons.forum_rounded, color: Brand.violet), label: 'Thinnai'),
          NavigationDestination(
              icon: Icon(Icons.videocam_outlined),
              selectedIcon: Icon(Icons.videocam_rounded, color: Brand.violet),
              label: 'Meetings'),
        ],
      ),
    );
  }
}
