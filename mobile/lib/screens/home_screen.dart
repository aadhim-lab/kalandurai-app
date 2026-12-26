import 'package:flutter/material.dart';
import 'package:kalandurai_mobile/services/auth_service.dart';
import 'package:kalandurai_mobile/screens/create_meeting_screen.dart';
import 'package:kalandurai_mobile/screens/join_meeting_screen.dart';
import 'package:kalandurai_mobile/screens/meeting_room_screen.dart';

/// Home screen showing upcoming meetings and quick actions

class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final List<Map<String, dynamic>> _upcomingMeetings = [
    {
      'id': 1,
      'title': 'Team Standup',
      'time': '10:00 AM',
      'date': 'Today',
      'host': 'John Doe',
    },
    {
      'id': 2,
      'title': 'Project Review',
      'time': '2:30 PM',
      'date': 'Tomorrow',
      'host': 'Jane Smith',
    },
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Kalandurai'),
        centerTitle: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await AuthService.logout();
              Navigator.pushReplacementNamed(context, '/login');
            },
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Upcoming Meetings',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),
            Expanded(
              child: ListView.builder(
                itemCount: _upcomingMeetings.length,
                itemBuilder: (context, index) {
                  final meeting = _upcomingMeetings[index];
                  return Card(
                    margin: const EdgeInsets.symmetric(vertical: 8.0),
                    child: ListTile(
                      title: Text(meeting['title']),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${meeting['date']} at ${meeting['time']}'),
                          Text('Hosted by ${meeting['host']}'),
                        ],
                      ),
                      trailing: IconButton(
                        icon: const Icon(Icons.play_arrow),
                        onPressed: () {
                          // Navigate to meeting room screen
                          Navigator.push(context, MaterialPageRoute(builder: (context) => MeetingRoomScreen(meetingId: meeting['id'].toString())));
                        },
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: Column(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          FloatingActionButton(
            onPressed: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const CreateMeetingScreen()));
            },
            child: const Icon(Icons.add),
          ),
          const SizedBox(height: 16),
          FloatingActionButton(
            onPressed: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const JoinMeetingScreen()));
            },
            child: const Icon(Icons.call),
          ),
        ],
      ),
    );
  }
}