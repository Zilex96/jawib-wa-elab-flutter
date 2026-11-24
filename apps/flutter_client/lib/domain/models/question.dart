class QuestionOption {
  final String id;
  final String textAr;

  const QuestionOption({
    required this.id,
    required this.textAr,
  });

  factory QuestionOption.fromJson(Map<String, dynamic> json) {
    return QuestionOption(
      id: json['id'] as String? ?? '',
      textAr: json['textAr'] as String? ?? json['text'] as String? ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'textAr': textAr,
  };
}

class ActiveQuestionPayload {
  final String questionId;
  final String categoryId;
  final String categoryNameAr;
  final String textAr;
  final List<QuestionOption> options;
  final int roundNumber;
  final int? turnDeadline;
  final int timeLimitSeconds;
  final String? explanationAr;

  // Media support
  final String mediaType;
  final String? mediaUrl;
  final String? youtubeVideoId;
  final int? clipStartSeconds;
  final int? clipEndSeconds;
  final bool hasMediaDelay;

  const ActiveQuestionPayload({
    required this.questionId,
    required this.categoryId,
    required this.categoryNameAr,
    required this.textAr,
    required this.options,
    required this.roundNumber,
    this.turnDeadline,
    this.timeLimitSeconds = 20,
    this.explanationAr,
    this.mediaType = 'text',
    this.mediaUrl,
    this.youtubeVideoId,
    this.clipStartSeconds,
    this.clipEndSeconds,
    this.hasMediaDelay = false,
  });

  factory ActiveQuestionPayload.fromJson(Map<String, dynamic> json) {
    final optsList = json['options'] as List<dynamic>? ?? [];
    return ActiveQuestionPayload(
      questionId: json['questionId'] as String? ?? json['id'] as String? ?? '',
      categoryId: json['categoryId'] as String? ?? '',
      categoryNameAr: json['categoryNameAr'] as String? ?? json['category'] as String? ?? 'ثقافة عامة',
      textAr: json['textAr'] as String? ?? json['prompt'] as String? ?? '',
      options: optsList
          .map((e) => QuestionOption.fromJson(e as Map<String, dynamic>))
          .toList(),
      roundNumber: (json['roundNumber'] as num?)?.toInt() ?? 1,
      turnDeadline: (json['turnDeadline'] as num?)?.toInt() ?? (json['deadline'] as num?)?.toInt(),
      timeLimitSeconds: (json['timeLimitSeconds'] as num?)?.toInt() ?? 20,
      explanationAr: json['explanationAr'] as String? ?? json['explanation'] as String?,
      mediaType: json['mediaType'] as String? ?? 'text',
      mediaUrl: json['mediaUrl'] as String?,
      youtubeVideoId: json['youtubeVideoId'] as String?,
      clipStartSeconds: (json['clipStartSeconds'] as num?)?.toInt(),
      clipEndSeconds: (json['clipEndSeconds'] as num?)?.toInt(),
      hasMediaDelay: json['hasMediaDelay'] as bool? ?? false,
    );
  }
}
