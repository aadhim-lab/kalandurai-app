import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kalandurai_mobile/services/meeting_service.dart';
import 'package:kalandurai_mobile/screens/meeting_room_screen.dart';
import 'package:kalandurai_mobile/screens/meeting_people_screen.dart';
import 'package:kalandurai_mobile/services/invite_share.dart';

/// Create a meeting now or for later, with an optional passcode.
/// Hand-written: the generated version required a date and time even for "now", had no passcode,
/// and never showed the new meeting's ID, so nobody could be invited.
class CreateMeetingScreen extends StatefulWidget {
  const CreateMeetingScreen({Key? key}) : super(key: key);

  @override
  State<CreateMeetingScreen> createState() => _CreateMeetingScreenState();
}

class _CreateMeetingScreenState extends State<CreateMeetingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _passcodeController = TextEditingController();
  final _dateController = TextEditingController();
  final _timeController = TextEditingController();
  bool _isScheduled = false;
  bool _busy = false;
  DateTime? _selectedDate;
  TimeOfDay? _selectedTime;

  @override
  void dispose() {
    _titleController.dispose();
    _passcodeController.dispose();
    _dateController.dispose();
    _timeController.dispose();
    super.dispose();
  }

  Future<void> _create() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _busy = true);
    final passcode = _passcodeController.text.trim();
    final result = await MeetingService.createMeeting(
      meetingTitle: _titleController.text.trim(),
      scheduledDate: _selectedDate,
      scheduledTime: _selectedTime,
      isScheduled: _isScheduled,
      passcode: passcode,
    );
    if (!mounted) return;
    setState(() => _busy = false);
    if (result == null || result.containsKey('error')) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text((result?['error'] ?? 'Could not create the meeting.').toString())),
      );
      return;
    }
    final id = (result['meetingId'] ?? result['id']).toString();
    final title = (result['title'] ?? _titleController.text.trim()).toString();
    final link = result['link']?.toString();
    final startNow = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Meeting created'),
        content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Send the invite, or add people who use Kalandurai:'),
          const SizedBox(height: 8),
          SelectableText(InviteShare.spacedId(id),
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, letterSpacing: 2)),
          const SizedBox(height: 14),
          Row(children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => InviteShare.share(meetingId: id, title: title, link: link, passcode: passcode),
                icon: const Icon(Icons.share_rounded, size: 18),
                label: const Text('Share'),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => Navigator.push(
                  ctx,
                  MaterialPageRoute(
                    builder: (_) => MeetingPeopleScreen(meetingId: id, title: title, link: link, passcode: passcode),
                  ),
                ),
                icon: const Icon(Icons.person_add_alt_1_rounded, size: 18),
                label: const Text('Add people'),
              ),
            ),
          ]),
          if (passcode.isNotEmpty) ...[
            const SizedBox(height: 10),
            const Text('People you add join without the passcode. Others need it; it is in the shared invite.',
                style: TextStyle(fontSize: 12.5, color: Colors.black54)),
          ],
        ]),
        actions: [
          TextButton(
            onPressed: () {
              Clipboard.setData(ClipboardData(text: InviteShare.text(meetingId: id, title: title, link: link, passcode: passcode)));
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Invite copied')));
            },
            child: const Text('Copy'),
          ),
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Done')),
          if (!_isScheduled) FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Start now')),
        ],
      ),
    );
    if (!mounted) return;
    if (startNow == true) {
      Navigator.pushReplacement(context,
          MaterialPageRoute(builder: (_) => MeetingRoomScreen(meetingId: id, passcode: passcode, title: title, link: link)));
    } else {
      Navigator.pop(context, true);
    }
  }

  Future<void> _selectDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365 * 2)),
    );
    if (picked != null) {
      setState(() {
        _selectedDate = picked;
        _dateController.text = '${picked.day}/${picked.month}/${picked.year}';
      });
    }
  }

  Future<void> _selectTime() async {
    final picked = await showTimePicker(context: context, initialTime: TimeOfDay.now());
    if (picked != null) {
      setState(() {
        _selectedTime = picked;
        _timeController.text = picked.format(context);
      });
    }
  }

  String? _required(String? v, String message) => (_isScheduled && (v == null || v.isEmpty)) ? message : null;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Create Meeting'), centerTitle: true),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _titleController,
              decoration: const InputDecoration(
                  labelText: 'Meeting title', prefixIcon: Icon(Icons.title), border: OutlineInputBorder()),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Please enter a meeting title' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _passcodeController,
              decoration: const InputDecoration(
                  labelText: 'Passcode (optional)', prefixIcon: Icon(Icons.lock), border: OutlineInputBorder()),
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)],
              validator: (v) => (v != null && v.isNotEmpty && v.length < 4) ? 'Use at least 4 digits' : null,
            ),
            const SizedBox(height: 8),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Schedule for later'),
              value: _isScheduled,
              onChanged: (v) => setState(() => _isScheduled = v),
            ),
            if (_isScheduled) ...[
              TextFormField(
                controller: _dateController,
                decoration: const InputDecoration(
                    labelText: 'Date', prefixIcon: Icon(Icons.calendar_today), border: OutlineInputBorder()),
                readOnly: true,
                onTap: _selectDate,
                validator: (v) => _required(v, 'Please select a date'),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _timeController,
                decoration: const InputDecoration(
                    labelText: 'Time', prefixIcon: Icon(Icons.access_time), border: OutlineInputBorder()),
                readOnly: true,
                onTap: _selectTime,
                validator: (v) => _required(v, 'Please select a time'),
              ),
            ],
            const SizedBox(height: 24),
            SizedBox(
              height: 50,
              child: ElevatedButton(
                onPressed: _busy ? null : _create,
                child: _busy
                    ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))
                    : Text(_isScheduled ? 'Schedule meeting' : 'Create meeting'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
