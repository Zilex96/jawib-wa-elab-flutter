import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/app_config.dart';
import '../../../domain/models/game_state.dart';
import '../../core/app_colors.dart';
import '../modals/how_to_play_dialog.dart';
import '../modals/single_player_dialog.dart';

class LobbyScreen extends StatefulWidget {
  final PublicGameState? gameState;
  final String myPlayerId;
  final bool isHost;
  final bool isConnected;
  final Future<bool> Function(String roomCode, String playerName, String avatar) onJoinRoom;
  final Future<bool> Function(String playerName, String avatar, int botCount, String difficulty) onStartSinglePlayer;
  final Future<bool> Function(String playerName, String avatar)? onCreateRoom;
  final void Function(bool isReady) onSetReady;
  final void Function(List<String> categoryIds) onUpdateCategories;
  final VoidCallback onStartGame;
  final VoidCallback onAddBot;
  final VoidCallback onRemoveBot;
  final VoidCallback onLeaveRoom;
  final String? initialRoomCode;
  final String? errorMessage;

  const LobbyScreen({
    super.key,
    required this.gameState,
    required this.myPlayerId,
    required this.isHost,
    required this.isConnected,
    required this.onJoinRoom,
    required this.onStartSinglePlayer,
    this.onCreateRoom,
    required this.onSetReady,
    required this.onUpdateCategories,
    required this.onStartGame,
    required this.onAddBot,
    required this.onRemoveBot,
    required this.onLeaveRoom,
    this.initialRoomCode,
    this.errorMessage,
  });

  @override
  State<LobbyScreen> createState() => _LobbyScreenState();
}

class _LobbyScreenState extends State<LobbyScreen> {
  final _nameController = TextEditingController(text: 'محمد');
  final _roomCodeController = TextEditingController(text: 'JAWIB');
  String _selectedAvatar = '🦁';

  final List<String> _avatars = ['🦁', '👑', '🦅', '🐺', '🌟', '🎯', '🚀', '🎭', '💎'];

  final List<Map<String, String>> _availableCategories = [
    {'id': 'social_history', 'name': 'الاجتماعيات والتاريخ 🏛️'},
    {'id': 'riddles_logic', 'name': 'الألغاز والمنطق 🧩'},
    {'id': 'movies', 'name': 'عالم الأفلام 🎬'},
    {'id': 'series', 'name': 'المسلسلات والدراما 📺'},
    {'id': 'anime', 'name': 'عالم الأنمي ⚔️'},
    {'id': 'hussaini_heritage', 'name': 'العزاء والتراث الحسيني 🏴'},
  ];

  late Set<String> _selectedCategoryIds;

  @override
  void initState() {
    super.initState();
    if (widget.initialRoomCode != null && widget.initialRoomCode!.isNotEmpty) {
      _roomCodeController.text = widget.initialRoomCode!;
    }
    _selectedCategoryIds = widget.gameState?.selectedCategoryIds.toSet() ??
        _availableCategories.map((c) => c['id']!).toSet();
  }

  @override
  void didUpdateWidget(covariant LobbyScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialRoomCode != null &&
        widget.initialRoomCode != oldWidget.initialRoomCode &&
        widget.initialRoomCode!.isNotEmpty) {
      _roomCodeController.text = widget.initialRoomCode!;
    }
    if (widget.gameState != null &&
        widget.gameState!.selectedCategoryIds.isNotEmpty) {
      _selectedCategoryIds = widget.gameState!.selectedCategoryIds.toSet();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isInRoom = widget.gameState != null;
    final players = widget.gameState?.players ?? [];
    final myPlayer = players.firstWhere(
      (p) => p.id == widget.myPlayerId,
      orElse: () => const PublicPlayer(
        id: '',
        name: '',
        avatar: '',
        cardCount: 0,
        isHost: false,
        isReady: false,
        isTurn: false,
        status: PlayerStatus.active,
        calledLastCard: false,
      ),
    );
    final effectiveIsHost = widget.isHost || myPlayer.isHost;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Title Banner
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF1E1338), Color(0xFF0F0B22)],
                        begin: Alignment.topRight,
                        end: Alignment.bottomLeft,
                      ),
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: AppColors.surfaceBorder, width: 1.5),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.gold.withAlpha(20),
                          blurRadius: 24,
                          spreadRadius: 2,
                        ),
                      ],
                    ),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Text('🎴', style: TextStyle(fontSize: 28)),
                            const SizedBox(width: 8),
                            Text(
                              'جاوب والعب',
                              style: TextStyle(
                                fontSize: 26,
                                fontWeight: FontWeight.w900,
                                color: AppColors.gold,
                                fontFamily: 'Cairo',
                                letterSpacing: 1.5,
                                shadows: [
                                  Shadow(
                                    color: AppColors.gold.withAlpha(120),
                                    blurRadius: 14,
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          '«جاوب صح… العبها صح!» — بطولة بطاقات وثقافة أونلاين',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textSecondary,
                            fontFamily: 'Cairo',
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  if (!isInRoom) ...[
                    // Not in room: Setup Profile & Join
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppColors.surfaceBorder, width: 1),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'اسمك في اللعبة:',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                          ),
                          const SizedBox(height: 6),
                          TextField(
                            controller: _nameController,
                            decoration: InputDecoration(
                              filled: true,
                              fillColor: AppColors.surfaceElevated,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: const BorderSide(color: AppColors.surfaceBorder),
                              ),
                              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                            ),
                          ),
                          const SizedBox(height: 16),

                          const Text(
                            'اختر شخصيتك / الرمز:',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: _avatars.map((avatar) {
                              final isSelected = _selectedAvatar == avatar;
                              return InkWell(
                                onTap: () => setState(() => _selectedAvatar = avatar),
                                borderRadius: BorderRadius.circular(12),
                                child: Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    color: isSelected
                                        ? AppColors.gold.withAlpha(40)
                                        : AppColors.surfaceElevated,
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(
                                      color: isSelected ? AppColors.gold : AppColors.surfaceBorder,
                                      width: isSelected ? 2 : 1,
                                    ),
                                  ),
                                  alignment: Alignment.center,
                                  child: Text(avatar, style: const TextStyle(fontSize: 22)),
                                ),
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 16),

                          const SizedBox(height: 20),

                          // 1. Single Player Button
                          Container(
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFF8B5CF6), Color(0xFF6D28D9), Color(0xFF4C1D95)],
                                begin: Alignment.topRight,
                                end: Alignment.bottomLeft,
                              ),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: const Color(0xFFA78BFA), width: 1.2),
                              boxShadow: [
                                BoxShadow(
                                  color: const Color(0xFF8B5CF6).withAlpha(80),
                                  blurRadius: 16,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: ElevatedButton(
                              onPressed: () => _openSinglePlayerDialog(context),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: Colors.transparent,
                                shadowColor: Colors.transparent,
                                padding: const EdgeInsets.symmetric(vertical: 14),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                              ),
                              child: const Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Text('🤖', style: TextStyle(fontSize: 22)),
                                  SizedBox(width: 8),
                                  Text(
                                    '🎮 لعب فردي (ضد الكمبيوتر)',
                                    style: TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w900,
                                      color: Colors.white,
                                      fontFamily: 'Cairo',
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),

                          const SizedBox(height: 18),

                          // Divider
                          Row(
                            children: [
                              const Expanded(child: Divider(color: AppColors.surfaceBorder)),
                              Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 10),
                                child: Text(
                                  'أو اللعب الجماعي مع الأصدقاء',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: AppColors.textSecondary,
                                    fontFamily: 'Cairo',
                                  ),
                                ),
                              ),
                              const Expanded(child: Divider(color: AppColors.surfaceBorder)),
                            ],
                          ),

                          const SizedBox(height: 16),

                          // Create Multiplayer Room Button
                          if (widget.onCreateRoom != null) ...[
                            OutlinedButton.icon(
                              onPressed: _isCreatingRoom ? null : _handleCreateRoom,
                              icon: _isCreatingRoom
                                  ? const SizedBox(
                                      width: 16,
                                      height: 16,
                                      child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.gold),
                                    )
                                  : const Icon(Icons.group_add, size: 18),
                              label: Text(
                                _isCreatingRoom ? 'جاري إنشاء الغرفة...' : 'إنشاء غرفة جماعية جديدة 👥',
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                              ),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: AppColors.gold,
                                side: const BorderSide(color: AppColors.gold),
                                padding: const EdgeInsets.symmetric(vertical: 12),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              ),
                            ),
                            const SizedBox(height: 14),
                          ],

                          // Join Existing Room
                          const Text(
                            'أدخل رمز الغرفة للدخول:',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                          ),
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              Expanded(
                                child: TextField(
                                  controller: _roomCodeController,
                                  textCapitalization: TextCapitalization.characters,
                                  decoration: InputDecoration(
                                    filled: true,
                                    fillColor: AppColors.surfaceElevated,
                                    hintText: 'رمز الغرفة',
                                    hintStyle: const TextStyle(color: AppColors.textMuted, fontFamily: 'Cairo', fontSize: 13),
                                    border: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(14),
                                      borderSide: const BorderSide(color: AppColors.surfaceBorder),
                                    ),
                                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              ElevatedButton(
                                onPressed: _isJoiningRoom ? null : _handleJoinRoom,
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.accentSky,
                                  foregroundColor: Colors.white,
                                  padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                ),
                                child: _isJoiningRoom
                                    ? const SizedBox(
                                        width: 18,
                                        height: 18,
                                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                      )
                                    : const Text(
                                        'دخول الغرفة 🚪',
                                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                                      ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ] else ...[
                    // In Room: Player List & Lobby Controls
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppColors.surfaceBorder, width: 1),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (players.any((p) => p.isBot))
                            Container(
                              margin: const EdgeInsets.only(bottom: 14),
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                              decoration: BoxDecoration(
                                color: const Color(0xFF7C3AED).withAlpha(40),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: const Color(0xFF8B5CF6).withAlpha(100)),
                              ),
                              child: const Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Text('🤖', style: TextStyle(fontSize: 18)),
                                  SizedBox(width: 8),
                                  Text(
                                    'طور اللعب الفردي ضد روبوتات الذكاء الاصطناعي',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.bold,
                                      color: Color(0xFFDDD6FE),
                                      fontFamily: 'Cairo',
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    'غرفة: ${widget.gameState?.roomCode}',
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.gold,
                                      fontFamily: 'Cairo',
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    '(${players.length}/8)',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppColors.textSecondary,
                                      fontFamily: 'Cairo',
                                    ),
                                  ),
                                ],
                              ),
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  OutlinedButton.icon(
                                    onPressed: () {
                                      final code = widget.gameState?.roomCode ?? '';
                                      if (code.isNotEmpty) {
                                        final playUrl = AppConfig.getPlayUrl(code);
                                        Clipboard.setData(ClipboardData(text: playUrl));
                                        ScaffoldMessenger.of(context).showSnackBar(
                                          SnackBar(
                                            content: Text(
                                              'تم نسخ رابط دعوة الغرفة: $playUrl 📋',
                                              style: const TextStyle(fontFamily: 'Cairo'),
                                            ),
                                            backgroundColor: AppColors.accentEmerald,
                                            duration: const Duration(seconds: 3),
                                          ),
                                        );
                                      }
                                    },
                                    icon: const Icon(Icons.link, size: 14, color: AppColors.gold),
                                    label: const Text(
                                      'نسخ الرابط 🔗',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        color: AppColors.gold,
                                        fontFamily: 'Cairo',
                                      ),
                                    ),
                                    style: OutlinedButton.styleFrom(
                                      side: const BorderSide(color: AppColors.gold),
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  OutlinedButton.icon(
                                    onPressed: () => _confirmLeave(context),
                                    icon: const Icon(Icons.logout, size: 14, color: AppColors.accentRose),
                                    label: const Text(
                                      'مغادرة الغرفة',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        color: AppColors.accentRose,
                                        fontFamily: 'Cairo',
                                      ),
                                    ),
                                    style: OutlinedButton.styleFrom(
                                      side: const BorderSide(color: AppColors.accentRose),
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          const Divider(color: AppColors.surfaceBorder, height: 24),

                          // Players List
                          ListView.builder(
                            shrinkWrap: true,
                            itemCount: players.length,
                            itemBuilder: (context, index) {
                              final p = players[index];
                              return Padding(
                                padding: const EdgeInsets.symmetric(vertical: 6),
                                child: Row(
                                  children: [
                                    Text(p.displayAvatar, style: const TextStyle(fontSize: 20)),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: Text(
                                        p.id == widget.myPlayerId ? '${p.name} (أنت)' : p.name,
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.bold,
                                          color: p.id == widget.myPlayerId
                                              ? AppColors.accentEmerald
                                              : Colors.white,
                                          fontFamily: 'Cairo',
                                        ),
                                      ),
                                    ),
                                    if (p.isHost) ...[
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                        decoration: BoxDecoration(
                                          color: AppColors.gold.withAlpha(40),
                                          borderRadius: BorderRadius.circular(6),
                                        ),
                                        child: const Text(
                                          'المضيف 👑',
                                          style: TextStyle(fontSize: 10, color: AppColors.gold, fontFamily: 'Cairo'),
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                    ],
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: p.isReady
                                            ? AppColors.accentEmerald.withAlpha(40)
                                            : AppColors.surfaceElevated,
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(
                                          color: p.isReady ? AppColors.accentEmerald : AppColors.surfaceBorder,
                                        ),
                                      ),
                                      child: Text(
                                        p.isReady ? 'جاهز ✓' : 'انتظار...',
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                          color: p.isReady ? AppColors.accentEmerald : AppColors.textMuted,
                                          fontFamily: 'Cairo',
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),

                          const SizedBox(height: 16),

                          // Bot Controls (Host only)
                          if (effectiveIsHost) ...[
                            Row(
                              children: [
                                Expanded(
                                  child: OutlinedButton.icon(
                                    onPressed: widget.onAddBot,
                                    icon: const Icon(Icons.smart_toy, size: 16),
                                    label: const Text('إضافة بوت 🤖'),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.accentSky,
                                      side: const BorderSide(color: AppColors.accentSky),
                                      padding: const EdgeInsets.symmetric(vertical: 10),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: OutlinedButton.icon(
                                    onPressed: widget.onRemoveBot,
                                    icon: const Icon(Icons.person_remove, size: 16),
                                    label: const Text('إزالة بوت'),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.accentRose,
                                      side: const BorderSide(color: AppColors.accentRose),
                                      padding: const EdgeInsets.symmetric(vertical: 10),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 16),

                            // Categories
                            const Text(
                              'فئات الأسئلة المختارة:',
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                            ),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: _availableCategories.map((cat) {
                                final isSelected = _selectedCategoryIds.contains(cat['id']);
                                return FilterChip(
                                  selected: isSelected,
                                  label: Text(cat['name']!),
                                  onSelected: (selected) {
                                    setState(() {
                                      if (selected) {
                                        _selectedCategoryIds.add(cat['id']!);
                                      } else {
                                        if (_selectedCategoryIds.length > 1) {
                                          _selectedCategoryIds.remove(cat['id']!);
                                        }
                                      }
                                    });
                                    widget.onUpdateCategories(_selectedCategoryIds.toList());
                                  },
                                  selectedColor: AppColors.accentEmerald.withAlpha(50),
                                  checkmarkColor: AppColors.accentEmerald,
                                  backgroundColor: AppColors.surfaceElevated,
                                  side: BorderSide(
                                    color: isSelected ? AppColors.accentEmerald : AppColors.surfaceBorder,
                                  ),
                                  labelStyle: TextStyle(
                                    fontSize: 11,
                                    color: isSelected ? AppColors.accentEmerald : Colors.white,
                                    fontFamily: 'Cairo',
                                  ),
                                );
                              }).toList(),
                            ),
                            const SizedBox(height: 20),
                          ],

                          // Ready / Start Game Action
                          Row(
                            children: [
                              Expanded(
                                child: ElevatedButton(
                                  onPressed: () => widget.onSetReady(!myPlayer.isReady),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: myPlayer.isReady
                                        ? const Color(0xFF334155)
                                        : AppColors.accentEmerald,
                                    foregroundColor: myPlayer.isReady ? Colors.white : Colors.black,
                                    padding: const EdgeInsets.symmetric(vertical: 12),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                  ),
                                  child: Text(
                                    myPlayer.isReady ? 'إلغاء الجاهزية ⏸️' : 'أنا جاهز! ✓',
                                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                                  ),
                                ),
                              ),
                              if (effectiveIsHost) ...[
                                const SizedBox(width: 12),
                                Expanded(
                                  child: ElevatedButton(
                                    onPressed: players.length >= 2
                                        ? () {
                                            if (!myPlayer.isReady) {
                                              widget.onSetReady(true);
                                            }
                                            widget.onStartGame();
                                          }
                                        : null,
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppColors.gold,
                                      foregroundColor: Colors.black,
                                      padding: const EdgeInsets.symmetric(vertical: 12),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                                    ),
                                    child: const Text(
                                      'بدء اللعبة 🎮',
                                      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900, fontFamily: 'Cairo'),
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],

                  const SizedBox(height: 16),

                  // Rules button
                  TextButton.icon(
                    onPressed: () => HowToPlayDialog.show(context),
                    icon: const Icon(Icons.menu_book, color: AppColors.gold, size: 18),
                    label: const Text(
                      'قواعد ودليل اللعبة',
                      style: TextStyle(color: AppColors.gold, fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _confirmLeave(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => Dialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.accentRose, width: 1.5),
        ),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'مغادرة الغرفة 🚪',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: AppColors.accentRose,
                  fontFamily: 'Cairo',
                ),
              ),
              const SizedBox(height: 10),
              const Text(
                'هل أنت متأكد من رغبتك في مغادرة الغرفة والعودة إلى الشاشة الرئيسية؟',
                style: TextStyle(
                  fontSize: 12,
                  color: AppColors.textSecondary,
                  fontFamily: 'Cairo',
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.textSecondary,
                        side: const BorderSide(color: AppColors.surfaceBorder),
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text('إلغاء', style: TextStyle(fontFamily: 'Cairo')),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.of(context).pop();
                        widget.onLeaveRoom();
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.red,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text(
                        'تأكيد الخروج',
                        style: TextStyle(fontWeight: FontWeight.bold, fontFamily: 'Cairo'),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  bool _isCreatingRoom = false;
  bool _isJoiningRoom = false;

  Future<void> _handleJoinRoom() async {
    final name = _nameController.text.trim();
    final room = _roomCodeController.text.trim().toUpperCase();
    if (name.isEmpty || room.isEmpty || _isJoiningRoom) return;
    setState(() => _isJoiningRoom = true);
    final success = await widget.onJoinRoom(room, name, _selectedAvatar);
    if (mounted) {
      setState(() => _isJoiningRoom = false);
      if (!success) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              widget.errorMessage ?? 'تعذر الانضمام للغرفة. تأكد من صحة الرمز والاتصال بالسيرفر.',
              style: const TextStyle(fontFamily: 'Cairo'),
            ),
            backgroundColor: AppColors.accentRose,
          ),
        );
      }
    }
  }

  void _openSinglePlayerDialog(BuildContext context) {
    final name = _nameController.text.trim().isEmpty ? 'لاعب 1' : _nameController.text.trim();
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (ctx) => SinglePlayerDialog(
        playerName: name,
        avatar: _selectedAvatar,
        onStart: widget.onStartSinglePlayer,
      ),
    );
  }

  Future<void> _handleCreateRoom() async {
    if (widget.onCreateRoom == null || _isCreatingRoom) return;
    final name = _nameController.text.trim().isEmpty ? 'لاعب 1' : _nameController.text.trim();
    setState(() => _isCreatingRoom = true);
    final success = await widget.onCreateRoom!(name, _selectedAvatar);
    if (mounted) {
      setState(() => _isCreatingRoom = false);
      if (!success) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'تعذر إنشاء الغرفة، يرجى التأكد من تشغيل السيرفر.',
              style: TextStyle(fontFamily: 'Cairo'),
            ),
            backgroundColor: AppColors.accentRose,
          ),
        );
      }
    }
  }
}
