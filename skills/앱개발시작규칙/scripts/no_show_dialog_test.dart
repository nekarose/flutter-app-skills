import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// Flutter 3.44 의 `showDialog` 는 windowing 코드를 끌고 와 macOS 출시
/// 빌드의 gen_snapshot 을 죽인다(_window_macos.dart `_Rect`). 창은 `showGeneralDialog` 로.
void main() {
  test('lib 에 showDialog 호출이 없다', () {
    final hits = <String>[];
    for (final f in Directory('lib').listSync(recursive: true).whereType<File>()) {
      if (!f.path.endsWith('.dart')) continue;
      final lines = f.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final l = lines[i].trimLeft();
        if (l.startsWith('//')) continue;
        if (RegExp(r'\bshowDialog\s*[<(]').hasMatch(l)) hits.add('${f.path}:${i + 1}');
      }
    }
    expect(hits, isEmpty);
  });
}
