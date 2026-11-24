import 'package:flutter/material.dart';

enum CardColor {
  red,
  blue,
  green,
  yellow,
  wild;

  static CardColor fromString(String val) {
    return CardColor.values.firstWhere(
      (e) => e.name == val.toLowerCase(),
      orElse: () => CardColor.wild,
    );
  }

  String get arabicName {
    switch (this) {
      case CardColor.red:
        return 'أحمر';
      case CardColor.blue:
        return 'أزرق';
      case CardColor.green:
        return 'أخضر';
      case CardColor.yellow:
        return 'أصفر';
      case CardColor.wild:
        return 'ألوان متعددة';
    }
  }

  Color get displayColor {
    switch (this) {
      case CardColor.red:
        return const Color(0xFFEF4444);
      case CardColor.blue:
        return const Color(0xFF3B82F6);
      case CardColor.green:
        return const Color(0xFF10B981);
      case CardColor.yellow:
        return const Color(0xFFF59E0B);
      case CardColor.wild:
        return const Color(0xFF1E1B4B);
    }
  }
}

enum ChosenColor {
  red,
  blue,
  green,
  yellow;

  static ChosenColor fromString(String val) {
    return ChosenColor.values.firstWhere(
      (e) => e.name == val.toLowerCase(),
      orElse: () => ChosenColor.red,
    );
  }

  String get arabicName {
    switch (this) {
      case ChosenColor.red:
        return 'أحمر';
      case ChosenColor.blue:
        return 'أزرق';
      case ChosenColor.green:
        return 'أخضر';
      case ChosenColor.yellow:
        return 'أصفر';
    }
  }

  Color get displayColor {
    switch (this) {
      case ChosenColor.red:
        return const Color(0xFFEF4444);
      case ChosenColor.blue:
        return const Color(0xFF3B82F6);
      case ChosenColor.green:
        return const Color(0xFF10B981);
      case ChosenColor.yellow:
        return const Color(0xFFF59E0B);
    }
  }

  CardColor toCardColor() {
    switch (this) {
      case ChosenColor.red:
        return CardColor.red;
      case ChosenColor.blue:
        return CardColor.blue;
      case ChosenColor.green:
        return CardColor.green;
      case ChosenColor.yellow:
        return CardColor.yellow;
    }
  }
}

enum CardType {
  number,
  skip,
  reverse,
  draw2,
  wild,
  wild4;

  static CardType fromString(String val) {
    return CardType.values.firstWhere(
      (e) => e.name == val.toLowerCase(),
      orElse: () => CardType.number,
    );
  }

  String get arabicName {
    switch (this) {
      case CardType.number:
        return 'رقم';
      case CardType.skip:
        return 'تخطي';
      case CardType.reverse:
        return 'عكس الاتجاه';
      case CardType.draw2:
        return 'اسحب 2 (+2)';
      case CardType.wild:
        return 'تغيير اللون (بري)';
      case CardType.wild4:
        return 'اسحب 4 (+4)';
    }
  }

  String get symbol {
    switch (this) {
      case CardType.skip:
        return '⊘';
      case CardType.reverse:
        return '⇄';
      case CardType.draw2:
        return '+2';
      case CardType.wild:
        return 'W';
      case CardType.wild4:
        return '+4';
      default:
        return '';
    }
  }
}

class CardModel {
  final String id;
  final CardColor color;
  final CardType type;
  final int? value;
  final int points;

  const CardModel({
    required this.id,
    required this.color,
    required this.type,
    this.value,
    required this.points,
  });

  factory CardModel.fromJson(Map<String, dynamic> json) {
    return CardModel(
      id: json['id'] as String? ?? '',
      color: CardColor.fromString(json['color'] as String? ?? 'wild'),
      type: CardType.fromString(json['type'] as String? ?? 'number'),
      value: json['value'] as int?,
      points: (json['points'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'color': color.name,
      'type': type.name,
      if (value != null) 'value': value,
      'points': points,
    };
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardModel && runtimeType == other.runtimeType && id == other.id;

  @override
  int get hashCode => id.hashCode;
}
