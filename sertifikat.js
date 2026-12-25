// Sertifikat chizuvchi modul. index.html va sertifikat.html ishlatadi. Bu faylni o'zgartirish shart emas.
(function () {
  "use strict";
  var QR = (function () { var module, exports, define;
/* qrcode-generator 1.4.4, (c) Kazuhiko Arase, MIT */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));


    return qrcode; })();
  var TPL = {"1":"<div class=\"a qr\" style=\"left:250mm;top:21mm\" data-f=\"qr\"></div>\n<div class=\"a sb\" style=\"left:88mm;top:22mm;font-size:12pt;color:#383285\" data-t=\"Aholi salomatligini tahlil qilish ilmiy-tadqiqot markazi\"></div>\n<div class=\"a sf\" style=\"left:88mm;top:31.5mm;font-size:54pt;letter-spacing:.06em;margin-left:-.5mm\">SERTIFIKAT</div>\n<div class=\"a t\" style=\"left:88mm;top:55.5mm\">Seriyasi: <span class=\"bl\" data-f=\"seriya\" style=\"width:24mm\"></span> № <span class=\"bl\" data-f=\"raqam\" style=\"width:32mm\"></span></div>\n<div class=\"a t\" style=\"left:88mm;top:71mm\" data-t=\"Ushbu sertifikat\"></div>\n<div class=\"a sf\" data-f=\"ism\" style=\"left:88mm;top:77.5mm;width:186mm;height:13mm;border-bottom:.35mm solid #23213f;font-size:27pt;line-height:12.5mm\"></div>\n<div class=\"a s\" style=\"left:88mm;top:92.5mm\">(familiyasi, ismi, otasining ismi)</div>\n<div class=\"a sf\" style=\"left:88mm;top:103mm;font-size:23.5pt;line-height:1.12\" data-t=\"«Aholi salomatligini tahlil qilishda tibbiy statistika|usullarini qoʻllash»\"></div>\n<div class=\"a sb\" style=\"left:88mm;top:125mm;font-size:11.5pt;line-height:1.35\" data-t=\"nomli 36 akademik soatlik oʻquv dasturini muvaffaqiyatli|tamomlaganligini tasdiqlaydi.\"></div>\n<div class=\"a t\" style=\"left:88mm;top:145mm\"><span data-t=\"Oʻqish davri:\"></span> <span data-f=\"dan\"></span> <span data-f=\"gacha\"></span></div>\n<div class=\"a t\" style=\"left:88mm;top:155mm\">Berilgan sana: <span data-f=\"sana\"></span></div>\n<div class=\"a sb\" style=\"left:88mm;top:176mm;font-size:11.5pt\">Markaz direktori: <span class=\"bl\" style=\"width:42mm\"></span> <span data-f=\"direktor\"></span></div>\n<div class=\"a t\" style=\"left:88mm;top:188mm\" data-t=\"Toshkent shahri\"></div>\n<div class=\"a\" style=\"left:235mm;top:157.5mm;width:39mm;height:39mm;border:.25mm dashed #8f8cab;border-radius:50%;display:grid;place-items:center;font-size:12pt;color:#55536f\" data-t=\"M.Oʻ.\"></div>","2":"<div class=\"a qr\" style=\"left:233mm;top:154.5mm\" data-f=\"qr\"></div>\n<div class=\"a sb\" style=\"left:33mm;width:231mm;text-align:center;top:33mm;font-size:12pt;color:#383285\" data-t=\"Aholi salomatligini tahlil qilish ilmiy-tadqiqot markazi\"></div>\n<div class=\"a sf\" style=\"left:33mm;width:231mm;text-align:center;top:42mm;font-size:54pt;letter-spacing:.12em;text-indent:.12em\">SERTIFIKAT</div>\n<div class=\"a t\" style=\"left:33mm;width:231mm;text-align:center;top:67mm\">Seriyasi: <span class=\"bl\" data-f=\"seriya\" style=\"width:24mm\"></span> № <span class=\"bl\" data-f=\"raqam\" style=\"width:32mm\"></span></div>\n<div class=\"a t\" style=\"left:33mm;width:231mm;text-align:center;top:82mm\" data-t=\"Ushbu sertifikat\"></div>\n<div class=\"a sf\" data-f=\"ism\" style=\"left:53.5mm;width:190mm;text-align:center;top:88mm;height:12.5mm;border-bottom:.35mm solid #23213f;font-size:27pt;line-height:12mm\"></div>\n<div class=\"a s\" style=\"left:33mm;width:231mm;text-align:center;top:102.5mm\">(familiyasi, ismi, otasining ismi)</div>\n<div class=\"a sf\" style=\"left:33mm;width:231mm;text-align:center;top:112mm;font-size:22.5pt\" data-t=\"«Aholi salomatligini tahlil qilishda tibbiy statistika usullarini qoʻllash»\"></div>\n<div class=\"a sb\" style=\"left:33mm;width:231mm;text-align:center;top:124.5mm;font-size:11.5pt\" data-t=\"nomli 36 akademik soatlik oʻquv dasturini muvaffaqiyatli tamomlaganligini tasdiqlaydi.\"></div>\n<div class=\"a t\" style=\"left:33mm;width:231mm;text-align:center;top:137mm\"><span data-t=\"Oʻqish davri:\"></span> <span data-f=\"dan\"></span> <span data-f=\"gacha\"></span></div>\n<div class=\"a t\" style=\"left:33mm;width:231mm;text-align:center;top:146.5mm\">Berilgan sana: <span data-f=\"sana\"></span></div>\n<div class=\"a sb\" style=\"left:33mm;width:231mm;text-align:center;top:163mm;font-size:11.5pt\">Markaz direktori: <span class=\"bl\" style=\"width:42mm\"></span> <span data-f=\"direktor\"></span></div>\n<div class=\"a t\" style=\"left:33mm;width:231mm;text-align:center;top:174mm\" data-t=\"Toshkent shahri\"></div>","3":"<div class=\"a qr\" style=\"left:193mm;top:157.5mm\" data-f=\"qr\"></div>\n<div class=\"a sb\" style=\"left:24mm;top:18mm;font-size:12pt;color:#fff\" data-t=\"Aholi salomatligini tahlil qilish ilmiy-tadqiqot markazi\"></div>\n<div class=\"a sf\" style=\"left:23.5mm;top:29mm;font-size:58pt;letter-spacing:.06em;color:#fff\">SERTIFIKAT</div>\n<div class=\"a t\" style=\"left:24mm;top:71mm\" data-t=\"Ushbu sertifikat\"></div>\n<div class=\"a sf\" data-f=\"ism\" style=\"left:24mm;top:78mm;width:192mm;height:13mm;border-bottom:.35mm solid #23213f;font-size:28pt;line-height:12.5mm\"></div>\n<div class=\"a s\" style=\"left:24mm;top:93mm\">(familiyasi, ismi, otasining ismi)</div>\n<div class=\"a sf\" style=\"left:24mm;top:103mm;font-size:24pt\" data-t=\"«Aholi salomatligini tahlil qilishda tibbiy statistika usullarini qoʻllash»\"></div>\n<div class=\"a sb\" style=\"left:24mm;top:116.5mm;font-size:11.5pt\" data-t=\"nomli 36 akademik soatlik oʻquv dasturini muvaffaqiyatli tamomlaganligini tasdiqlaydi.\"></div>\n<div class=\"a sb\" style=\"left:24mm;top:134mm;font-size:11pt;color:#383285\" data-t=\"Oʻqish davri:\"></div>\n<div class=\"a t\" style=\"left:24mm;top:142mm\"><span data-f=\"dan\"></span></div>\n<div class=\"a t\" style=\"left:24mm;top:150.5mm\"><span data-f=\"gacha\"></span></div>\n<div class=\"a sb\" style=\"left:114mm;top:134mm;font-size:11pt;color:#383285\">Berilgan sana:</div>\n<div class=\"a t\" style=\"left:114mm;top:142mm\"><span data-f=\"sana\"></span></div>\n<div class=\"a sb\" style=\"left:194mm;top:134mm;font-size:11pt;color:#383285\">Seriyasi:</div>\n<div class=\"a t\" style=\"left:194mm;top:142mm\"><span class=\"bl\" data-f=\"seriya\" style=\"width:24mm\"></span> № <span class=\"bl\" data-f=\"raqam\" style=\"width:32mm\"></span></div>\n<div class=\"a sb\" style=\"left:24mm;top:172mm;font-size:11.5pt\">Markaz direktori: <span class=\"bl\" style=\"width:48mm\"></span> <span data-f=\"direktor\"></span></div>\n<div class=\"a t\" style=\"left:24mm;top:183mm\" data-t=\"Toshkent shahri\"></div>\n<div class=\"a st\" style=\"left:229.6mm;top:153.6mm\" data-t=\"M.Oʻ.\"></div>"};
  var FONTS = {"SF":"d09GMgABAAAAALAEABAAAAACHwgAAK+gAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGogYG78KHOgqBmA/U1RBVDYAhWgRCAqGuwCFrW8BNgIkA6p8C5VAAAQgBYhEByAMB1uhzJEC6oZp1+nAA/dcNxnAy/npEq1DW0rEY6Mjnbda9SIB6Bplt6eQu1WhFRNzZv//////imQih11CL22qBsPmbbyfPWigMNAiRUyEMzelTfAGjtTEFkROySLcPOHmiCkR0cEbXSRjhz6JhDyMrnZU76w8Uac63zQuHbrHZLMHdFOzTCRG00ZiAgUJgmJhDU75FNESV0fSxjy3PyKL2GHTWDRGKhtWjTCNWSmI6OW94MX7HW/Ru1oYzN5tPeLOJootG7GrRw2/OtVmqv7aRJFHuO+oerjtsg+lBL2u7soZbko4mln81fej5xpzcsziEx7Vac7D0EziCrBor+NR5o+89E8w3ZLRyPMrXFr1l+zFWUM/V3/W0XXat+7+MlIZ1GJW1eRp0v7p9VzX2itvY2/4Xf4PlUX/Vjwe4CGbE+0uRvEyEMeNBzFE1VK2M7uixdO+0H/Y3rfuc+eN9BnYRDIhV+6FzNluCpgSomYIl/NySV7zJvlP3rSvNf2vqFCnQIuYDQoMfKgVkw2boYXBGLING4wxcWyDAdpmd4goVqE4xYjeZr8u7JVrdVnYCSoyo8Go2OZmxmMMY0YVMoDLWS7XFqieSnLmOdMkp9Jee1WhYlhboDYo+AZ0czYH3wY+F5gzUWTv7IGZUU+/96H1nPv+1gq1NgPCIhEmJGEoZIjCxPIIiTIolE+x/L+Ha5r7zkiKLMMY0x/BEySfMugZPaunNzu55r8/gIFyVXaSM6uv71xWD9hL0MI5k7aXdF+CV0NWBMLoCaeOilrfL6tv70nQKId/lp9Gef5CIgxC/oTCODSB0czC3CpaGi0TSqWKp4s6YvswgXIi299FsDFWAQYdVTLZXjOf1GiMwXuc4v9szT+Jzz66kZWLIyJNEV0GGESk6ZL2hDsHsoupFQBBAARBBKBKC1PrD4zwTdzvtQFOfDfxAsym6YuMX5G88wrMH9t8J/n2SgR5oTR40ECo+ETldN1pg/NiGcALg3P9e9++b/82YUhN6Ak1h6TMPdtunJSPC3S9ckrHnDQ8tJ/sdvusFku9zyY/LEyTGPorYYIGwVrsAgABg/+nU6WV4ikINgdQAYI7fdv3WuWsAsCwddkCBHIcZMFeYowZnA5XeltqL9vmdAoEAERBGMRBIST8mFPfqpuRm310OqK0H4BOxJKfE3ULlk+f2O8qXWXLdQoEaXnMTX29hfz/91V1ffd/wvofJCV8UrJBuhGOmAO41RUupU/pHf8R0MfDIyQCUAHwSZMA1YDvBsA8JuBGkCpwLZRSy1QLihohq324VSitUmm9TaWvdCYnk7M5nrImU4bZ2VodpoyDT6Y4k+N1yLhnC1aymP0RzQqrCbkgJPEIK/n/TfWzfW+GFAjyB0Fc2/qbtU5yyEUDUBQ3hNg6VBm4bx7ezHsckBwQDIAiqEhsYFCmdBZvHiYgkSDFvyFEOWWt9CPXeUOsnEKZq5yLzq2LfiQnbie72tZd67pyXdr/WuXsTr0AO821j/NLVoaoRagIg1Ao079zdW/nHtPDcansDvfA7VEaI3MfMoWKwyhLecrD8+/v8tuZ3SCY8UJLpP+zqESRVcuU7mnV9atwVgrIYo7MAuQBM2N/ezNe7d/Nv9I5pbDSO6xDREZG3JlCY6YyMrT/paa2BzysbC+cYAwHDkkRo6Y7Ov7yd6W52NVSxD2lBCqWTrE+HSmtMpwxrli7Kl20ncZFJfjvxvN17qw+u+9ZScaXJGN0JxZ1ktPcs0tPrVpVlYuIESPGGBFRVXvfBw1dOCDhTF+gl6XixbCYk29FpQ7H1MwZqz3Liv72dao9L6WEMAxDTtRkqeUBSe4LKU4jxBCQfaX/9vG6Y8yyI9GU3e9l/9ZCVVQQRhiKJvlhTDUYzNruvzwieEF8KL7IbYlWN3saUSDV05szi6Ik6FeyxxWWIBZjtMYYY4QQRoTM+TdGBDAc4EwAggtILZB6GRC2+BzClykD6lcdiBG+A3RQuIChYgckjeUDrEDFACun1gOWlCdRhNDQhNAzhLCzhwjhChEqNESEyBAJEkIEBFOGjJStOFWqTDVq0gADUqu2NMig1K07jTIqjTM+TTQxTeEbaLfCQH3KAx1WHei4+kCnNaXzWtI9k+mB6fTEYnphPf1mK/0hU47ACYAvQq90ufY75owvso2dAXf96N+giFghFbziDWMWbPNArx3NRCaccLaQcMVHLLfS2XmyuLW7u5ZTz76y8X3dLwgUpkyXLW9R/Zl+17LKKtvset3nXPIJTy1csX56aeceQEBQ/aoDZHoeA01D2jABgoGka9Ekl3DKrd33GCBowD58ftMx4OxPF2Dat2pTcY3erxkWzLj0hu5x+gUasReFr7Oee0Tl1lk6q8X4hFOz/Uot78N7s94HQPri27cfCCk0+HcfQHKRi3nq6Mb7gG/uBt09I4MZjToOcDvutBVIQovILPvwbnV/Hmwasu9Tzpd45trXn3yuOg/GrSx3c8nDj4Cg6CFM0Ow/eC4irh88VHUR148G6gxxgQKg64AAEHjNnTWOWG65rjriHQUPiuBT21YQlo8D3gQOEDcZBLiyOIEEAHHxlI+sBDmf5EwVdYGcfReGDh2ewXN4AS/hFbyGN/AW3qFDHqWD9XB6gIM8KIAiWEEIxEAsxEEj9KPFD7bsteccxpNfIqZ+q842ph3G/XYU55MQNoNFzxVfPOx0ZNPs+atlx2tyBJmFjsYM3HQJETCIyZ2ZauwRz2pP+r1M3iO8F0oe+6apkDq4xtdaXJF1BwWvzUPWmkfxt9YodStuUJM+F/2WYaPipDZPdwGP7pwtfxsCKotz4xWr7hPL2LC0hE2S+CnribOnUP/CgFLz0YilTqI8Ekg7QJrFJ8v0f8FOHRx83tC+1IIa63ubZBOlIELNbPw7JzADrUyi8kWx0bX1aBFqa8QHT5tRBstEt+ZXM9A9J5AyrLk6nalL4nE5+AxX+geYIDemxiJFOCAq26BnpbNbba06dpTMq1mb01biwaqOXIaTVvCYIoUJCTQkmOT6077gxQtHVZUkIciF2FqLj1vDZqIz74y9xI3W0yPkQYDt3MG/x7mnyxBWcVSRe9+b1V6pWCUVeiePYpxB+7CcDS1pOROIWJJVL3HHY71AzLs51CzrGtQ2qRckGwZSal4SjXNkprpUTmn1ta/LvVrs6s9jSt1Feq2122DP+dfTG85ZjLNMhM+wL//6UxzDXvX4WDW1v4fKlTrtSCzge/iG4GhBJ/EQn7ObhVYOMMz57ljTi/7EtOep67JGYyeP4i1vUH3Ms23Xrd5FeFqJ3VE62rAmD+G6RLJO8f7MFMefZqrA3zbvkP51iob5wYMRPVlxko36Udlp0sXBhCUka/eIecopCu5sZcSTN2N+pkkXWJgphFkwS2XD6ZUj2orLo+fYr0SjT9TpdlmTPjc0G4EdZo7Wad5zA234W49jr41BKRyH2nq0YgETKv3PBZhYBcIHkyLLjm+XFMQvUcUITFppgpNXnpBU1CA0fcNEZGae2O7ZArHndpHbR0fJy9kZCgsu2OFCi3Kk6KJ9UmyxzpRaqrNll+1ceRU4X1GlPqu6Bhf7U7P+2mt3o4EGfNVQo24204677bfvRRdd+HlQiINfxhUutiYQAbaHCoqdCUeY3YlFjL1JRIL9SUWKg8lEhsPJRZ6jKUaRkylHmdOpRY2zaUST8+lEh4tdyRWo2Rk9Abg3uCBMSUAiTEvIIpiTtMWwKDmXwZLUWArLUmcZrEqDFbAmzVbCxvRLyoeslhPf+SaW+BETT97KU0jlKtNK9erTTvP60s3AhruRj0fOKl9vutu5vKXu5up2epjvt5ddftph9vl15znk73QmjQ5EEaQNFMWQdnQoD+nAS3nd+OmuhxjHjSLPcxMpi7wpNlheiG3WFwYAH0UiHUdhHS8qepqE7OmKGudqa19Uz+wGltQbuufexIPqpp5tbu7V/hY+XW7l3+H9qpigGI6cwYhxkXM4iHcegmIX8FPvU4I0+4w0+z4ny7kvqArdlz4bs4sCBI4kTNhGYIVvVKTI/ZUgYWQExI1Ll75JmTI3JVvx/qlRu2WtRrbqQnVlj84LgkPk/xcDzkHevR73mv2bcA8CBwQCAgdOPCDoCZMkSxaUcOoEaNLCTZsuNiYsQShkTYyNWyCUuIeFes8gPfcRlCG+4PPVVyK+ccLOnTsBnrxAmMQbyFRTQaaZBmOGGWghZoPMMw9kkV4ISy1Fi/EhmTjLQVZYgc82+yGc8gk+l1xG6nMV5JprMPrdgPC1r0Eeekho3jOQHz3H5xe/UNn0B4w//Ym0528ix16BvPYan//9D+E9HRFHcIDIQTgAkYfwAJSP8AGmSHYgUgoCalQMFu1Kw5e88oD6VYEnVVVBpqYa9IarDtQINeBMXxSuDMSAGRSHKyPD0JljAq7MzUNnuY1w9MgW6G22C+k+Ogqro5yG3knOAKs1kowRQi/KsDDTz88OXIWHoymqKHow0EMPCSSZPBSNwxdXiqq6agyPVofliRoIPGfB8HzBhgfMzLYwQtyoTkHSTLOkzbWG6c9tE7fTjm1rIaFBCzmYYIABFgRgQJKxgubE47TOEiQQZ4xgpbrNFosTBBkjeGn95nOiTAITI0+wcCdeahID6eRrzKLkWJIaXyYBlnI9sSoNrEmTr9U8HLpyaK+Nw5sz35uIl9UjEgrjanLc47VTrGN90PRvCJqvNoxtzFALevM57vebePltO4TMDKHA89ZAt2HyoUPZAC8OSgDlBLaDymHcTgzEES8paMpeMvBLy6H9XgXmCitNGLHNA5/BzplDXNxfcRIpjxCeohx3sXKKU3GqoXV0mu0fO3XU6pTlzp4/0Lpw2nFn6Ax2k9kyS4hFU3xx1lu/nE1nz2AbwDZAZxAyy82ZvVmZlTmYlRFj3HSyzEqxGGJIU2qZlfLy6ho/Y5xLgzH8o+nWsi7POcxJ6LBSsEsUHeqrjkhBmjFEDEmbkje2UyKWoblitBhIoNXYg5HGSix2q6rwGL9AIAADzzlUcG5RZKAFPfCSwUwiPuDAI8ve3ThrbMXQjX1O8oyLjl9drtcVrAscDGt+5Va41yJ+huL85GdqKMA4Jw9HkMGriI8s3qWemAQwxAWwZOgkE2EqitMIFvDEUOAC4CDrtCrlB2bSvlOrCM1KOZaJJ5kJMF0CvW6BVl8BzGdG+0gNBE7A6hxpqgd84AAjmBPUjOhkplFmmXBKAQVnYrTeglB2Ap2NglDPBbHevYd4Hx2Jfbc0KHtcPTnKCT/RBXR068xOLgim14azC3GAM14Ii6t5YXANZ7zr4ZigQa9Ml1ACpusiYDIGsy6tsEJMybD0VJVVZuGIDeX6WW3YCfOLvUdXZ12TV+r1fRLm+gs8z5D0xI01feEfWoibLfBUA4MEPOud/4kC811URgTAApjttnQwyPCcCGCHKwALTwAWgW4Uhb0Uh3NSGq5OWbgRGk8QXmUBHrUADSUwxydwTvUH6BIWdQQwgy5yoj0Jc+rSCpjGDMCQrgwC0iUkw+yXUxfEWcP43gk0SwWSD3VwxTK4ZbnljlWkeGhV/ogL0PPXSE6uCbk/KiCqG7IJ0uBnyu7sr7J7I7eO5PkOIJ7X5uTljiB5vVNw1f+7gMBOSQXAeCGAgAems8JRBohztL3IQ0VeHDVKSEollaimoZau0jPuYT/8xkGnCE0x5NcjSu7En7YCy1qhDEWnnoo93qjzamj3adHt8zCSz4zC/sHZ8HIOKeBSsksDbc3VPK7nb79BYLFVfLFDemSiVPsU9pQy/MbG6bXTOvAT/dFeqvOYkcyH8QVpfrDfG67QZ+c1xlo/q7rB2URkX3iLX94Wbbwrq75TLEF1bo+sp8dIas+m9utz55FVPX7znmWdfHvpZOMNyvAO9QMFWNnKdIffMDA2QBoOxgFEa0vBhsCE0DSihn2juOGgpOFy0SXmRjVB+OEXRJ9LgvAjqECiUqNE5UbZ36VAsuuBdSj1BD3BNBBCAMqqSnlSaXofhIl60szKdUCdzHgyXB+EEEJQEEIAAYQQQAghBBBOsr6Ef1B99wETed1Y9CDGPZccYBTxaCCO1tijzR0QOXz+pbw/tvO0SPXXLc+xAOS92C9y4/T5mUR/x/Jibup72QWf1Hlnz4hfX+UTdM2ZAP2SwF8BWLDhwIWABx8BapcIEIQiRJgIUWLESZAkRZoMWYzdm7s5hG5ziIbNIR42h2TYHNJhc8iGzSEfNodi2BzKYXOQw+6qNpD7/oBbh9IBa2vXAOWalbO+iK+kW4DmmmsoB+M198cT6gwm1WdGE2Y1O2ZOm2tdy4DCtcyj0HJ9VVKg68Zd6P/dSYLRW1mDwupbPcWFdQbz2IydWMRduB/7cATHvzv7E0dahWd/inT0l3/6VWXw5i/fMB3e/+UHhcMnv/wWTzgFky4z5SbT7jPjabO6bKBViWQYuqfC9meKcgID8Wjevbc3qCD6Qs4RguKlP/VWWCaAfvRUaNBylSFjJl7IVgIE36x95j3kK1CoSLHORFLJUUKDRYxNgINPSISHi6CcOkqHGtDkexZgjNI31xtlymeFvypxVKkeNbeVyCho9UyXC2rBKSYUr5eYWhXlgsTUzwmpzKPU45KbknfSJFobbbYs6BHp3zIoE9JnZWdkj+SYPI1xj4JFessGjVUW2G+u+DvyjYpPRY3kvP3MyMvxpni7qUPUGzqHp1eb8En9F4Ybhn+NlFgl9opz4jbxSklAtsG6ynbD/qH9b8fPTo5zCKc3UwDr3ZDbDI87s9Y6G2y02Tbb7bQLAIMTMTg8iUxhcbg8voCgqJi4lLyCopKyipa+Zi3a/W/EQQaME8CK3UGvr0MsnEeXSFdxcoU+ZnlR6qpurlFcJ2zvyrfL9uP4dfvzz+XxBZAUmossKLFE6hLFCiVdU2u02BaqwfDHHHHUMcedcNIpp+vbOuuut4GnllthpVVWW/MQkPUoRzHYopsEYuGyxpztExIW2WhMyxYvdk41dQ1NLW0dvYeBtDK7Dl269eo3YNDQA2MYN2EycdmKVWvWQYhY+7Z4SX9axk3PI7KgKA7FNGypUt9qR98r5q2fZVZZZ9OtbncHOOuz7T7fw978NDt33PfQI0pWMJgsEl8AIigkDIWJWOO31bE33vngo0/yJG0rkLYuTKR98gpufIXmyMIhq9DUMsbhCbZ2jm4yr41AKBJLpDIXis3N8Jdii3Ez4G7XnkEvBw7N+jo25O/UmXMUrym2tUjDILYhqoaJsTC2WC8fE1Q04dkh9pevRPIEJUuRKk26DJmymJhZWNnYOTjprRPlu0TpMvQbMGhIrz7LNmxaNG1fRlZCUur6z7LmvTCgC3CR4MIDga97WA13jIUtS54iJSpUqdF22RVX6dKjz4ix/1xjzoIlK9Zs4IjwlJ38yVcY8srjzI27ADMsttIqa31kvQ022m6nXXY74KDDjjvtY2edd8GnPnNZv+tu+MpNt3zttm/ccdc9933rO9974KFHHnviB089A7+mP3nhZ78ov/ndH7BD+Me/v/698db/3h0dY+NQhzncEY50Q9vbPzg8Oj45PfuQFVXTDdOyKW+1O91efzCcgDCK4STDcrwgSopqmJbj+oFQJBqLJ9KFYqlcqdbqjWar3en2+r//SKQyuSkCdSEfCqAoSdJkyVOkjCyiyKKKLqbY4oovocSSMsgwo4y73s2e9ao3ve19/YvN5JhvcERkdHHdr1FNS8/IttRqkCQZ+XNVo7St1rEBT92mhys7ctuufYf6bx3H5OFoW5rUynDzwg1qUXALFyFarDjxUpgwdc11lmzcdtc9tp6y5+CFt95z5sqdBz8QEo3BtwXHPCTicBjkcCPhB3ShyIkSLUasOPESJEqqlKdEtllChIlAlKZVm3YduvUYM+WfaYq9rwlrfRzkAa//C8wOUrz8tt4KFEdlKaSwEkrLrNs9yK6Xvc8prwKiE2mXvmjpf9hQvW7T1OzC8vbVPToHRTmokJzmfaPHLUyMJCZsPPIampcgNJHOFZZW1ydz5Y5ujvFCsBfjY3IUAwevCAlSZClQpUm7wYYba6ow0VJlK1Xvjy4kE+at21c+9sAgKFkCicpgdePH108qa09xVraD8Wy52dd2LjElPSu3oCSOceGgTlwtkKgMdm8glqlt6hkcn5jewPwjtFU7zCarC6+8/vb7H33anQvLxz73LQeSaczekNWD5x+dvIJOnLty68GzN9+4YmtcdJwCxAB17QPXNDRH4qlsQXFZZU19XGJqRnZeYUn/MrhZe52CkqqG1u7445fFT+Vmtr57HE0X6+eV5sbgemjn++Ddo+Qcgjx7UfkpPI+J6mkSL6IKU3oZFDmKwvfCcVDiJCh1Gnx3HpS5iAnqTSofoypS+xRUuo6qSuNLUO02GOEY5ZOOSzDGLfjLPSDzCmqAQS0oqi6TgKAeEjRAgwmhQQAyyjcLbDAlIvgnKsa9/Z2jRnlkFxfE0INYRjAjOSo4p4xgTlaMX4dyyw8WFAZ9ioJFxcGSkup4tqOjXVSNwXapb2rVCe9y3/OrrU5EV/pRQF1MZFf7qRkVWlBjsOZH8NiPYN2vYENrPMMtkvulo4N/1/vdrbNI7Y+uitDfHt0VsX9deqq0/veSVOlx+0iLjHj6i8z4BoqsBAaL7ISGohup6OmniT362GcowsowxyFLaoK9oNyMbKsFuVYr8q02FHoczTjtKHVc3IHa1FkEUFdxCKTuAoHUU5TQOO6aK04mkH/V6RxObzzV2eD0xVucT+Gr6d7n06NJ3Mc+CNMMH7rqjB8tL9PHmqsyfxKmWT51k1Kyfqbetn1ucds+xZLvHV9YGvqgzxc5Oe9t3nNc6Oba9SivmVcf+njQz5MBXgzyPlqIT7S/D/CNpXx9an7fwao3AJAvg9VvArFvsOYtEOzva99Gtfqij7DBT/CtPyOizT+JsBAftlAqll/o/MrgNxa/s/mDw59c/kJo/UaUPf7V+QSKnVuLlqYJMeNlKOGt+EcVZar/5AXdaO/v2++O/t364Hv+pOumSaQza4W4JMYCacagzuqUIquH7sUaoIeNMLxqgrH2dKcRs16zvub6VRxIkYMpcShly8P6lAe8RLf1vcGl2FgiZqkysZNbgXtLWSEOelSxVkhZJzRq1wtjlw0w+ntphOVMTcK5wwARQ7PIqQWON7SKGtrgh045Q5fcoVv0EG7PEGHvMEz5FCWZ00q0FM4qphipXFZipXFVuRInnQ23lXgZ3FWtJMjkoXpKlMVzSnKT1xRgxnsKMucz5KsZpqoP0zSG85ThK/vhpsNK1CPs5IGVL+l8b1dqIHP3zAguCajJl3p+lUbw/Atsy18bK2aC9OK35qqZYePt99aaWRDz3Y/2ullRy/tSZ8NsmPVDubtpdtz2sZJumYOwf6pm2+YkHZ9rvR2yX4iCdqFkQrJRcVHzoYTQYjRStHJ0CoFXGPwYfazfl7V7B/TmWVpg5Q7LynxYYUeXnYfs6um+aH6q+2eLM06ec+qC05d8fMVXPW72efjAoyceP/Mk8MN6x4sAITIDRcgNBBQGciiDPKqgGHXQAE2QoA1K0AWl0KC7UKgHzBqsSEHLxEE2iiijGIxRQhNlbDfKYVhDrSHNTQ1fp1a4KDoxZ2MSCJqlpVtl5tgVW8k98u57RIU9BxoUmFo+b2UEzdF/XLgy5aGTX+fNX5YgH8jPqgH3S9jKCyIZXVkk3KI7hfzGsxlnTSs0IzGzUO8IJizHFr+eW1zx5pVssSCCWFi6+KDMHywqvwKLxbKvl9RWj+UNqrCOx21GmH06IO55ekjfawlZe7cI2XPOrG3L+Ii+ZYkDq5h3MOo/d2itKhxhZzy64fq5je2v89Ss/ukOd+QzOha/4F8rXxQUgrNLNEX2IG2bfixg0pwgaV7oDi3AwLYoEq5lfoHV+poy1W3QivRXnc+ovxtM9I8cclP5zwvEEQTFLT1JoYABIHAwoQFqj0BmGwHlEOiiof0CpP+NMLgAJIxeCv0WJZDYIEEAzAf2LEBAQEB6UU96ApNU6qwfmwGtxffUvm80pIzsDkgryWONHmX9jcJvNzSt9azbSnnMGNUcWiw5mKjBxCQ+pnwpZFRttdfxCjhQdz0C4gNDSY6pF9k0t93ZAiOUiY9P3Pj0WGduuoN6Tx2g4i9FILOqMsfcuwHNmfEJMHWfy13OkYzAiaQSXMjRfcEKAaISza8QnbCXA0C671vPfgks2RYve7CNCINThm4qnqEyLn4G1KhVp16DRk0GaNZin9IgQQq6wLdghxkSfqo6PN16DDXMcCOMNMpoY16KjR3kTUFHvWydjWgve8Jy8/m7L8OsmvqB83NLcVrFSkh5YuUDKOOXfn7jinxBTgsmBbomLAoJM9nqqOQp3zYlFYpG2zikW6xRR0IWofqJZ4UXRqMkFyWUychnApdGSitik4rJSdlf4kG1Saa75KRvu4mAgfHKaU+2p+dlyibWwze6v+0wf0jBLMxP3gjcz+XNIs/ufGN3KoSJk/hwQvvQucLciNNx1Im/eCWSihqFpqGly8L1mOOmT/kzEeN+ZYB9JTVUtuzGXw38msf9qcUm/Vu2gxEAYg4ZrvcssZ4Uffs1esTgFe866uaI/WxsACgADmeouQSY63jzqWS81MCtw37U5/GB541Fn7IgF80fLeeYJwJkdy34oiAsSmPMortKX6Zxt4y0qKGRqbG4FZklaElrux2bpa3MPHzLzrRmtqF/W965LeSuFZ3ebM7Uyhdh2JjtVi3Ds6hW/zGG+NzB8gMZOtfkOEvasRFTcxmvzDZCTa9oZtKaTmyQpOERpWQOYoMqMlzwxT35srIwPZJm2T+vfl4cxa6QXvapqO6TGH17Uue1V/5YAYjPoT8UoyfLaDO1kX2JhVKiKvP2gHUg3chevwmjvvoNvUjX5JYTgDxxv7ENy8sDNsVqeF+z+UfuR06GLhsvecDbzsuSITYgQ2zMuoacW/YQse0I+gBUAuRuzVbgb4uP1LX0fwPtrVVWf9dsgyfX+6TUMmH3dXYX0l3NdjhWe6yvokOIT19KnwdBELlqXotTOgEx3Zw7dzBWI5ZBMq6z8UEPX2njQ5781Tf38XXK7mV1NTBqyrTVNtlsi6222X59jEf7ANiKtf24K1zpKlebWBMxxUUso5xOXXdB6Q9/cB0p+FQ8lT9SJPmqsnHqJUmQ7ztwgDbJrl1yDuLQDzzg4LUTgVBFysnufTJ/LA2XTbgwhBMgkOSM2CjIHpNUjUkh94Eg6iyQL4uMADUwbX+DX1rmHXqzS9tN1O97/hSHS4k77rqnPTqG+ZLDc0AqJ0kwU3EA/TNZruj8q7xUX4AEEhAqKMfz2wCrc6ICr1qcEp56SZB5RB3UQf8hgI6kHsZpYaQiZ6GP/OrK4wMx15xP3MLEYkuaLSN3wDCtTZS22Eoy7R3DpSAIDIFSTcD7lghjfIYx1G9ZMNIJxI9ZKSE5N9C/RD4bVelfuDsUbUPRObR6CPcNiyTDpBQCwwQyEwRFGmIDYQa8RE/vEhVAEwWlKPtjqhAZQioRUXh3oA+Im4eXj1+oMOFyrSVoFp4rRyOIEatQkeL39DmoQSOVn4aNMDVrieKK1ffyAbr2k9irROQoUCKjoKKhU2IKhdKcuA7j5vL4QL1FGmfAH+b7y7/2xoDwwQEBVtT4p8W1V9CDdT4a6Rf1y/oVfC3R41Zxwh12YaJy9ALBw+ARXudU1affGpeGVEwjvGuW6FYm071Gf++Pvjy/dma646fn1uxL6F6U4fICunal2AR1gCL8UQNxQvTDrRAw5Yu+s20Nmv+KbwysqEv5SNz1RElTgkj/EkF9j9gH+n7Rd0YWBzWgH9ZP6qenOu4GrYMu+wPAfMnceRzh1R5gIGU/9TjdFC9BoiTJ8uQr8EuT3/68uxWjzHf9P5IZs+bMW4gDHxAz8aLBMRzHGTgTZ+FsnINzcSKSL4UgoU4DUBpgqlIMZnevK4QSEOhkQvVE6JSu1XUJw9Oq23S38IQOPVSEwQJtUy9IWo1B1JmFqIFhuChpQOzrHo+7ooR7E6Jt9I1Zk2rSTRbwRyigoalJJ6AoSr1MY9ed9cV7bdBqyxJS5TRXpyvI/dT34kKRoESHnbc8BFlklc104/rFnicKzzOjBExVVsLgXHVdTWhS0FjmvZNejj8yRSDLlBKQSmL10PkQBkTCKM2d+g78I/5nLBVn6ldR3a15hN9dmUuxgAytdUdRHF6i3s2MUko+tsuR88XgrfF38Tl7DL2N+sw/kzVwkqJEi75rrNg61JCX1wWMmbHWJjvsczhCU8ICLf21gfubIupvjbh/IJJ0Vpf2j0X24G0TBEKII98lLYcVXdbqLGe50ikXplt3rMggvidtRWgrwloR3or8rSjwrPgbMQkKNOgyYeGuJ176CM2Nj5nm67XCukna950F6devX79+/frrT2CYMpDYYP9kWJMw66PmwGg4OBH2RMeVkz+LeYREyFChw9ANNh6w89J7X7nwEmBu4UjXXXfdddddf66ji2lQiTYSsMMBJ1yZhyt2s1PI13cFcB3U1FdrnfXQaNPOaiGzBeAslpdYakJeUF5uhU6y/9XWWGudVHLATTbbYquXqV8sfRT2X0P9H6nhRmZW2lIoxVLSgWTVUlMS2mqWVmmXjpgwI93SK/3CCq+X1B+sqTtOG4UAuVeAnF4yk8PKjvXZo2q6YVq241LGJPM3z3wLLPRB9yxYb4ONQWKf7vRlsFdKPW9COpvkhHCXOuaBPiAH3atEju12iDRkz6Xss1+fUkMOkfuIo4457oSTTgk2jk8kmHPovSAiEEGR2431N3LjTTTZVP+aTvyJ/fJgvoUWW2q5lVZba72NNttqu5122xsrFMZczxI7vbdOz6PRWAFBhubZERjBUzZXT7lzUpQvG5VbBeMD6jTURyhpDbJyI+oQnMaAbxqbkaHxUJtNaK83jRijv/j0WO6yXsGtSA8KL5Yemwvv2I5nBummrslZ52Sj6M994UsXk1YqgyJ/d9BhRx130mlnnUdJzIgNCyFEN0TNiwlZkA1FeVz+ClRQZ4mOVbwSlcxm1GUaZAjBCFiAMibBKK84ylIW5QP2rIbqNqipICqO2wXLSA7f075Joec+BKdeV12LFmEgTIQFOZALCSguq8pWrt4RZBbO0MscEAlasrwWZb1dLqSjf+mN70WOrucosLhT1vUkl3zQXmm36qqpvJYj11eDYhfbXC3VWm2SzgE7q6u6q6d6pTrSj3NwSEclOrpieMDVtaYmarKmVJ4Drq/pmqnZ4yv1DA0QeCZEp6OzMlwsgfEARJAUogCniOVmw3LJCEUsveYN0eR5qJtEsH4alsCJjjgsqAjteODhaqKG6iVkHAb+zi348BxTSslhArRmCIOtEND4lBp7DDWkZpTQE3YwOlIhESfy4E7UwZ/vJ/rMgWA0BQB5DnLbsuJLE4WjOOA58td+MyVqW+7PYWdwne2uBYhQdjnklEtuHZWZwoi5yqPgQt1EMxAzXxRzYk+cZLk4+aSc1ENQLYllPJt9ck6uWAkGKSE6S58HV5zKU7Xo1JzaU7cFOuWexbOkVEJGh8mTxKiBeTMqTFJZsgzIvqehACOxUeLGy/8+EUFipMlRoEyDDgOGTF13k1kDP/u+Bx6x9wLYEF8QD9C8kAeNqWIm0NKZ0khNYdRcBcRXMKNMrkMkAO5A5pioJyZimJjW9YhlIpJjOsh5YNAzjNlU6zofsimGAxCEH1Dy5IjDBDxi1MC8GZXuaK1+ELDoxcEBeXm2ABxbX9orULFsZT4pvCjXvxv+SYmfE9RE9+nESn7PAJojcgF4BwCf3hcAZoOCVJsNoBSav9MDN5h1AMkXTJmECkg6C+UDMGPv5ifqHCUakHUCmpuf2ERsaGDgoc1LZW2YBE/ppBAb4sOMv99fH7jsO1oPquFJnQRiQbzDJtDkbb7gyZIn+57seHxRtr+UH5wAs3B4ie+3smI/IbpF2DkO9o0eeHelcEf2yxQgMr59Qs4VlRwxmhHxklDQM7ByeAkRrdWWDjrjKaYucmUBNxK7tweuw3CqD8D+J7GIpxJcxnKcklWTysANXo+eWpm0ucO68HR5Kpb+ZVjhilamwpRKF/YKtWVXXIoN+cTcw+1LVMvEKfgWhZj9nJ3VHdhT1EPuIg/jTDDPM4ABBIMDDhsuQoJZGKFcU4sVcTF205ZaunH9Is+bWvqZeA3Nptu7rKba6qmjrvoGrTZpxqw9tsPSTzbqejfkk18h+T8nBZcRobTSKw5TKdX4/3ajoDceFpNhzwSOTGE1Be5uwNNNUN2GLwsEskGoOyCzRKz7iGaLRA8R7wHSPUGqx6j1FpVeI58Dqr1BKTtke4VGH9Dqk6Po9JUrobncN67miG5OGDSJUeswbK1T/Nc05i3IaE5OGxW0RWk7lXeLsm5W2W413aq6RVXt0dQ9GrtbQ3cZ3AEDe0Rr9xvUfp09rKt9ejpsRI8ZyaXjxnbSmE4U/3rSawYE6TpgFAB79QAw9BNAcw3A/V8BeOU3AJZ+GWDq7wAADAV2OkzGxgGqviTPJGiAAbtpSDYlM5obww2RhSVlPjG0QZNAI+2qYhojE+L6FT4pSNNZYtayUT0xP8vvjoKj4EzJo0w2a7xg6EZtWhuoEqMMTL7mUBEjjXbYLfMOWMa+F6wT6KlRt0al1ZeTMS8O5J5ogE8SBEqyqe861BGF1pUVMAzrtYbKkgpWsqfmiY20U9aYxKiow60pp4U1nYFxi/nBDHAPwUDBCSruJyuxOyAQDKM25sM4PG0YjZtXox/WSKVT1xvEBNa6XIMudwAGzHl3u4YrAh3TI0MFRwtoWBRrljVaLYCVTJf2YctUO180D+Be3a8WDmzXXhE3TbjxRniZqiUzE+2JVmJD5IPkcX26xgbQ1STEwK17be8DPNm2D22TjnRHrQar0icAZwOCghxswOwp72UCJQTs0RB2MKmJEGjIsEyqbpT2lDxQps6m6V7e4+BANbNsURjPcWo0tQ+oEBSnIRgYh0F840nIjEyPySuCg+C3bcWh4isc8IEhxpAreU5jWoM4wYT3Wy/6PryBuJGFs0H3qcm9QPCJP/7ySl6dptTKBlHKcJsHgZCBCAotpSQ7hJ4X0uALwmBTVefvF7ZPuWVPrjPW4q6BnZZz/r+wMc18nBM3DZssHwGyvCRYkjVdC+pG5NU5SK9r0hIloi6hzHNd6Ei7DFzm0pxUiU5S5Vf3P7cZhYwm2TiqRuIDmwiVg8oVogIVJzu6H3Z0mAR3I7TUi5HcBx35VmkpGJx1X+yUf9ZFGBA/jYsoLk5Jvd/TZkNFYsWaWmEsJ0HX9uVIVbFymI/olFAhe5tyoRur50p6vpilXZi0akRcSUWlu/4NDymYu6d+df+UbE9Ui0SrvCs6VlXSSvND3eqMstccNI+wsuOXGc2zn+BDqvZiR6dfTPv55fJrzlLXHiuxKt8Um8iiklbZOLFrm1H2loPlEVZWnjXdIZu8JzKRxytJeM/ZWDLgr7DlE7/fk24j0psu64LQjg5YfPgvSWO767ObuRvOHybGu13mxB687m5eXb86KB6sQondbDj2WZC1H3+J7HYnMbn3UUuyl+RxF8qnBXiqtD6eLntuo5aIRUF0Wc8PjrXL3KmSwgCFDSxdSYJbnHDDUe7JnA37L4oJoZiDoIIV+1PR9/rhKJgjhF7ubJhZ/WAUvDiki7QfygeDqYVTjOses7bdt6FXpmeAEwWOE5ixw4A/5jmO18HsbDoNknbVMtcLgmFI02uv70M0FceRxzQPcDMw9Zb/Su80vvXXLkNw7L0o4MsMJj6SexAMHpzg+hplSODxfRuABMxzZgBC4Kz46orSGZ8xn53J+oCIKZDFJYOllHpspiCSUYGz9riW4LBuTDFP1qOayWGIwhmdsUhIyNR0qYf9dLmX6O8VvfynE0LL4IKfdhHBNI0KI5aBMiCCFSwa+g1uQi4tc+owXIbvt/beZROLzRGt7uxVkZ3UNLjThE/o8T8J5X4h1zxNTcynfhQPFpd7m0Oa3FbyeDYDguhqBteQDO/e7Lf21s3ShsYx/X65uGx0D7BoccPZs9R+SKKllEYfU5OB6oXwxoyXquZShh+Zb962uM1r2m/t7bjhEyKWvLLIAgW0ANO0XxKDgXVO1DOiI0so2X8eW/Nyy7/H+1zmdjBUktAsi+Fa+S+ZDRvF0bUG0SprlcTuQ6qa9SB1DOsM4jOV54KGUAqQMoe02coi5ZTXLjGmRJn0nA7APMN/Le+YNJaC8yhxCZ3YHbg6qqonW8Q1euvGhqbpV5riyvhBIG42YlHbIFlTdWyhRsy8Aa+nDEGzoJxH2F6imo4u2yKbeFCNANEFisXknJ8oLc0QE8Jjjbifn80p9l0kT+LGoNnVJ5a4YWieWWLgoFFpt6jMSjR1nxujkzZrIyIGqfz4tWRCmivo0hzJrBUMTq5apKRYYfu299YGm0WV5nDvu5RYc5AmnHJ34/PqHGCniTby0GKmb4s9thdq3AxHvkFcWcyY0povVTNPInOE4ty8oHoNuogzpsKTbvf8L7lUu87y/ddb6qs4H9NQpxjW8uAl40zUzxW1FM1oHlx7C31/P6sPqTbREmYyPVZT1AM7JzYOLd5ekFDPK5+ZcfFvqsras/ddDjEqLkue93rbmVr4A8MGLJ+138cYOUxzFNZSh46VG8DCsd7e3d+1RZo6SnvPM4jW4sC82i5104C3MJh+aytAiqf3pFc76yzgqa/xq1riRmx476feUYzhBF9iM+AddJnKKsy8oUeH0x+7xu2Vba1g25gMN8OonUrZBai/Wgwz9m+FYgzXWh5KnLpUvPl12XI4uezmIibgkBPwtI3k0tYpp0UeKF+5HFyzPlCDA0G4d9POySZqRBqrjnOY6pmfk/kktIB/8RVVCyfdKWUDH0fm3MbWa1nOT7xEl+/Cd9IVgZEa1QNPts/UigaQzEVcs3B2bRkwiG5zFcKMiVYdOyufZmX3mXrSmnmzWnwRCHDY379destzFcNOTU56gMaHqQOf5qakKJ8Cojxq6rM/su22axsXMsKNbG7t9Iwm3swIzXmMo/Uw138dGzAsT+O2cEhvmLx0Yj76qFY/cbYYTXg7CpCk0cjRGjhbK2lA5lHUCHP/1o0XO935qOOcmXgGo307JYFRMEu2sAc/adWcPaCf7R6QeRw0JGHFFKvIW6lJwfYy9DBVs1AewNb8xw4nbMRqVV7sZpq/lAkHDBBjT+krr80hdYG0DOJfN8ba3t7//V8HIqx10YWHZhEnQnSqjyQ1PRnqwWgeoUFnSH5qZj7ldjkhgq17Oq4lETLEvHoEQxvKLcO5Sa3WvjAyfCsBt9Fd+yzzK7XNohHKz9nXWTOmp4/pdLa+h73kWtN9Cn3srtoBdpucy3NP87vVPOOJQQdTITUQAzQX4D4j77lPvp54fWsNm94Lux2hLUDZyXeORz7iP6VHqV3t70YOAficKMi9GrbvCYiYbArb29PqdClyn92i4b79PzewP763J1dPhBf743sfkhznLOylIU0X8XtztHgY03kMvx6w62N20jX1WfPjkG6n/BLqgku/gqVu90ME2sDSpZH3LVCt/x07BHjagdRR+ML/FS99s4005K6QuDJrbE/bic+CybeBWpCetJFtWdUYHNLGv4eN43+rz73XygsZ++QHcXw/9Bdl7BZLhz+I1e60w2NQZ7h1BFlyN7e4xk6ag4aHI/ZCKwblyCmwAgtZC5zmC50Xy9UQGm8vRWpNXtQdtv03IulQcpGz8B2OcZFLDkeponkTRLA/tulAQA1NOt9GOL22eHnnfPwTDUm2vASPHWDTfvPBtMG/CHznMKbcm/ODae7r89zE6PryH0KyL3rhS5Yu83Lr1ZCs4dB4/M2SFdkHBnKmuG0E4F19IRaYirocvKBhIPpTdq7E2PT80KuEFMeHHDBN4sP4Jj28DoTW85ryfsswjf16ZJcVOLqtKuMeh+x08vIMXd/J1WsP33Sl0hOdbZQqGg4FTKikzdXtE/PeiKnT7DC7A57SXVJltpNuJ6GtipxXsIk3VdwI7S8S8K6ucG5oC0s8E9wHRuSRnq1r2ZExALUfHGbzBph16bxjyGnoUmcuKdkoWVyWEkklCYHgH8+J7ntsZQbAa254XCHorR05FjdhgssOe9sX54f2hfW55tJmsPr5Byw+rdpa5aYnyNFqn+WCYFPsH+uBZZENpgvAM54sky5b9KkonZ4CWQqobuJfIg2NSMbG2Vba1XX8zt1Vgm3+ChcpsWeyXbwi0IUK0d3/Fnq75tWsSDEfdXO6rDs/sIn9g3ckJ2Csn7C8uror3o3WhJRyNx3OrEWulEkylo/fPOglbj8GqARAgKTe2xKeeZQ2J34bWmyVr+Pt5yskE9i4Nl+MY/4s6x2Fx2faD16KN/kgrbENt1MtLGhj0yfES9PGYQBHzNsVaGBK6uYtThGbkldHzn4dnUJ3y9V0cIPtb5ZluUnf7vic4uLCgILMUDidMR6PAYTUpTkdSGxedyIaMiAQrmekZNFlSa7gDVdjBvJJMMvFuKfKg5B31Gy4438OxA4WUwRrWUpi/NrZcQahd/ZRV9MVaQtGeufDswJhi/ZXCIZbIKuIG8bS+FkMAHYld2NlApCqkfu+YObK1VAdDjXMTibTLWB3Ll5LADwPCFTCCspAzgVcadZy0RHTpqjrzDZl9YWhmB9u5papr7g18ggpxvRWye7RIorTw+TU5N647qlmJnWNKIwGUWwl01mAo3WknPYqEsYncizPijen54JNh5XRzOIdiARMtXm9DPY1oliIhqDu62hWpHAxOBIBv07qI97Vbs3jem18VbMZdRUdppcL+9/1CoZESOufIc1sDHn+Bf6kpsH+HtSx5T8FT6K9HxzyGw/HgboDAxZ47JtPcUdECOUegeIHWNIjCQsh8q1iMHHRrvyojwXcvaG1XO2b3YKXzrsYM7BzwwcWKdjKnABzg5fT6vQHVrJ42CY4/W4rAKxT+wK5Z6CsFLPokU5rhhn5iMRg/YGO7zbvb57ZJIiHeUyO3AY+hweW03LVopzzGcyq4Zh0Q9I0RdNgtsP9dPWRnBs1jNH+rX31biHvwwCvGzrFASPdMifcsVij5mfJOiyW3LMG+XDtvmwkXo8uT//imFsfLmLOML2y83AwJ6U5x/WmDL/B6hCtSq68BOvqbLHipuitnf+AokW0zhENxyni1BBKGuogsFZ+B88a7SM+swTMfR8gAQZC+mh3+5gSzBEZ7Z2QXpF8ND+7Mg5YhIxPo6N85gRr4kWykbdbP9CJwBi2AKHc0Vod7WJdXvCfZmlYhEQhGm3MxSh2Ta2kUVgluYP/Xvx13ot0qjs98YRC6c4tzQcsalMjrS2iaru+rqG2q/HcqTWNTz7W7wgzd4oX+ND5pMmi1R5dqMXAO2RHtdsH66XiT77YQQYTyeYtGcbzboUhcL7RX57BiE/ETWdXTJhRo9zf65nh+LrQ0dIu+1D7B9KTETWyVGfXkVMWWkM7ADLt3lSeIWjnAwQUYa5VyVgZQVYFSN1Tha/B7W3agPNbFFa9KaQAEZV7JW62eQ1q0q5IZag0vpDIwvaudJsGPkPuFzqXymmjdrArdA0dKm18LUaESlDC97j2xJH71JqoZlwv5TwWFJJfaf/nif3YguZoA9i174Wi77TR33nRN8hl/XxmsxxCZzTQ9twVzy2rVNs0zfVcV7h1JuQe0+9yMdjzCrRXnBs+v7bpuLrMJ45++mTU//AKdCNb1WqwQI0u7bUc3NeGobDdMrVIqgXWMDngxr6WSeOQCrsfNX9ZsKoxeLdJsXrs6pVVu6IHBJqqG2PsBfSaiVjSfyotBPyn9zmuuA0aA1xKryNX7jmEsosSEU3ZLWFfBvE0xTOTKJqo//yCt2Lv3IM3dO9iAnYF7+yjv1+iv63+Uw9+12WxSN4+ahPS0jGVb0U4adSRC/gDQsw9/Ow1uM++5ElB4hDxHrdWZDaa8Wld3vFZf/QTTYQaP5YfPWUegZ4WiR6cVB7dd9hnMfT/KIgLISisVwlmMTStaVTP5EkSUCE215Obqq/11FNft/vIj9cOqD9GUkWMbyh0xc+Bj2rEm1umqURPa70pbqptD+5AiU1VTAMMG75kgSuIjgc1vUCDgPcFYN7+oQU3kO7SuswiatCtFACt+hDx95rLP8abWHSD4GUIftf4vyzBO1jwooPfj/6LjL7rXsOGwlh4wHJRB4WmJDmyDUghsmr6VgEiQ+gBOxRKqJsMEePC/p8WRLKs0YPUFLHFmfkWcmt1Xjaq0arYZo6z/mKytG0byzuIycIasw+L2z2FmoV8N+qLoe00vtfdaiW4WBDLwEIffeUnrPBVqKuWRmCNbLhQFiaE0iwYT55GuPDLp8cC9GZ+2HQYJMTmDaiMxd4+ATQgNsND7UE/IzVSjEsYzR6+s953fEwNxx0xNh3eYIwUWU11ucrXqzfaQDtEMm8Kn/FQkBuqUc55FtwnAP1AKftlsdT2SBKPqIMCN8TmJowcRt98E9xoJjTEOvMvlkXDQnFilfLOU05OFAXjHturdkpA4UwtbHYCqO9MSFcor/CsZqZwK6AowrhMXanlDr57yCwVdhFLwHRjoIP3uNRP3bEbtffo6Rf1YrcckMEte+dObWi7NMv8GCTF/Q0bBdLA7sC0xoeDii4UaNQxf3IRB5YQ/SkQHK42XchTbXm2t0nZSuqekBgeYF97VndqVk05T/c7hXUsDYy23p7guwBtqZg1uSnzimBuaVZbGEsXmC+CDPTnqxVHpxoWy6y70wJc74EGpJnVKPZZdkr7fC2r2YajRSHGMM47j3jjU/vIeV+B/ebasWeEXPcWo5OrMX45kD0VjHlbcKq6+yPi4Zkgv1EblpoxuOqrUyE6vOaSoHc+ZHMeDpA+0hGstk0IsK++GrvI3g32IIvSbq4U2U6SYv7jjkKRwNzWAcE2JRJ4+c7FtksavJF4gAWwYeUdQpNNqHfehWgH+EpMlnRgRj9SouzPSHUOffewps7uoswW6vNWwILsU6+YovexdtFqioCFF4IFXe1XecMTnBxPOGiBhprteENdLr0jqIapvoJ7qZayLoGFeT5RHFHleSNcBLTUxF69UfZlkKbcx5r2I2vQbQ68uP3NoV+fZ3W2Oa7CAbnQ+88c5mr4hucf/BjIvAw7L6fCiOeBbhz5hlgCb9hxUCt/j2M7eLM1UerwBbbr6MjjX1PDexR6ichVXEHnweXUdOQ5qkDTc3naFsymMN6yVYgXXF3ArORhpgMJKCLXODtq7QWuABuAP1WqBag+V2OCG7urd35gt4l2P/GC8XqjuU/uO8WwdlV4pqlj77VpqLGMyDLmRQNLa6sv89JId3SAiCGupd4mHpzengZ2ycXNgYfk6rM317fUHYV0Z0GwenA1HDAMPzw+cqg0HksH05BCMRfeNqGG7gOM0vS5MLRCYsGxfT0O9na7mQB7Bm9RQ1LioW59rZdLyJk7CkYJuH6jflFMYSyUVxKwjNiAwbW/YNimafBmPC9x7UjUKbbcRS8+SbWJs1QYsVFAI9iSlD4OqDRDUUUlTELJbIIG1rYRaJH28NJizb/txPXEoK0Ggi2mHSx4jUhTrJfY6NwO8Jh9FIvDQQwOTV2GzHgO86DhcstQYSKpx3286frWVNqk0mhOGbn+HwX8UbYetfnFCpPTeL3LwcL33MPJ0veVISUJP9eHlLcHOwtVE7TrXLcI5Palz+q11NcEkfwhWKDOmwpUGntE9U3Q3CtJIS1QzvZjR9mNyHTzjKkqQUBvddaXrfHMNVEh6L/E9q8MAIRv+4X9ab96+x5xWZ4ln31eMsyuHDL6TKV3oWnHxKBoz0fXjX6PECL2wvaHnPFZXHG3w7VbEOHZaZAJSRwNuY7P7nSXig7R05n9kyEyoRiWtlS4ZbFmX2kTpqMMKTCQ9Owpqj6frbwkHAZcBZp3VL0xwcWc9lzSHx5drGFDDgQiZmwGwFQ+8zS+oXVBQRiW3tFGOhARBjmHxNITdZ9iLxehz1UcH6NYAUJorFVPr3c0Gqom0MarUmMpyv2qCvwrUpru7bDLjlT4FIHutaelzflW4AujPUs3hMABNIOqjpPa2CqnMMwDFEj2snKGZmEcjaelkMUrc8KdHPZk4tGWsgB3Y0RShigv0m3epUoUaqsIUPxrCk+SfMQ4z17ReoFfJGIc+7Q5vh/uaay+mKHmqruj4rubKlHeAtEFm+N3eYgPuGPU6lLEzqQ74oznEjERMtddyLepzgn4Jun/xgEpMkg5TyytR3JU8rrnCBzH1YiDZNU3RnfpxqRG1JUm338S/BoJINF10bDcBCAMbaLmvwLggtwkkfmwS9FMRAoJJxgovuJqJ6k5mTNuVtkm93BisxavuqHradbzyCUHmSSssvWcMaOrj2uTLx+DIveWm7yDUApHjHLS4ztwGAxCz+tBSsk+3blySbuE7+F1yFR1AdHYelHASok8NZ7LQhQrPDoiRPgV385Y7YrOlegWFzssYnFJnbhVzy7DVyUgGx8bMe9t/88ucfYGp4ucXdH29PSSHs+YMVqago9zY+5G6bu53QbOwoZrUeeMr8nCmeGeWGeiu4C1cuFonRDxHY4/elfXC90V4UFpbDie7M4iUltqvoIle1HPbaEGq3gDGBfhKz/SRIuNor05GpkekIp4hNC5pzrpKXRHyNpFO2LUksDzt57eqJDRIR3QOEU49jwTea6d6WfQprQaVbroRYSkMhvlPg6l1HNTQRsOw9VdzzQ5cfZMxQ7Uy435i5EKJxou0o4DWuW0cvFJdh9HeoiXxrrDXensFh4E3lI91PSQmJvnsuvu0KdrCww0NViyW2SoyJB+PyRyqMcQyCEgQ87b4K0n+iC5tDl/3g20u4dNPgSDqxpqecgzy5DZL0Ae50ati8h1bGkZ2DMPVyqOT204JLE323yRzJZVgTHsSugAmcb6NgTMBz785I2QXwX+7ydQ4av/sdBtPkctQN4Ff3uCIgSihLO0/13ibsQP+0A0V4IVAj7O73WF5QRN6fJaPkqYyw/WFBYljUUIpVJfQBjuyARDKlKla2OjBM5k1Snmm0mz+D7dDvtbE6wJb6etSS9M5H88QhVjerrNM6hZ5ORPXrRZ1OIjeTDKVCGB/tYb5/5CY5j+6av/ZWAsKzJhCoWtBOBEyRwtnHx/i3U2tUXUnuQZVYlRh/nYQiuZAdFWTGLTZlsLgLDGUHkSh6VAIFqWGPJFS6CMdtipLOOTbVVxy3+2E+borfGWADdLGZcrGrC0p6AnCTCX/NQeGWH/I859KJ/lJTzG46BaAwL8SjPkHQtK0O2U3T4wWx90RLOegKeXW4hN5oUEOtjXRCqYL+VYAoXsY5OILD70zzjdkwDfj//5nsW1/OXx7CPuCd4WN+EHsqND+jGN490x4WWibw9b2SxamcxNdq+Xake7L+2adjdjbke+sVOZEjXdIpK6bTrcot2lHVtoMDqHtWEUbGCJAKB2C/ehKwgAandxP7qswcONhn4P3Xi2nL2QTz6m775Af0r0u5Ets7+HPrqwmrdYTD1l7Hp7kwPHkhbXXVUJ/OVILvJA6wQcrx82e8GplwPr5YO8z/kb50740+uHzVt0yFJAM02JsRKRsqyAAGENfozWWDy+T6Sv+Z1pSTlaG/KMcIJXAfb6lPngD1OOojkrymRW8X/2pjxdyli2iKvAz2s3PS9x5PNQroPa6TlcafKty11QOdee0WvYh6HC1rNtZJjNF60K1F/zfkvngD8Zr1iW2/NGqR3dXz0khT2By4FN7LcTw+gat/ucXJxedW/UZo7JqCF8Yfrs6BEU2Og3btnDKVAfxtTwDYkxR5/dBntNmfcRpeosVj9fzLkVXD2sJsYGlrq5G40WJ6FQY+y1xQZ+rQvzOe4OEmmZhddQgS0DetNpo/0Ke7iLtuqme0WX579A3B61n8aB7a9ayMyD9A1fvsWqS5jXZQ0LaYlfICX6E6qHEnK+lFMLEBIVThuauK8AopY/mSFa0m88XEpG48tb6WSmWTrhxV8eaeBX2o6GBQvVNs2fOGOvs/UBL1KsgTeWm4uW8VscFvetVCUUAHsVb9Tl6rk9ryy12JvL5XraMIqh/h/GexiUzQsPdIQqgVZSJwbkbDUTh7SZNsGEbmdVLRZ2jz7MhKh93od4NVNJm9jLUk0M12VeU8BdpVL7p4Nvn/nB+f7D79h3731Pfnj6W7qAjPfB0RlbW9kfbJrkeZnS1sDLqW1J4WTKxfmOT6jzcCFfmob1zv5UqLLymGuLDIsUnnhmaU9ki0q0Y0m4bDfjEXF5U/Z766aaT0rS3IAZXwaDbi8YXlaw8jl0Mk4/TpxKSEzkC8u9XE7brga/qX0GeIg/EZ2O61WKn8tlvjSLzaCqgFUSUoV6qo3qTnFVuvtKpP0u84E8TJkv/Gco1fJaqOx3s6/HxnMKfpNk1XyMF4xQcKlQCF65dHcgS3I+Otib6Ko0lA/p8OFmTrWCRXF2ypvx874MF/NTFaFErOwtJxgvfcCcpcu1WNqZ8AEEijrPBXfgaMd5KcQ+H1Sg0VqbckZUFa86r7EvlLluxHOpJDmy/b+/UZYBPnRl6HrN/Tm9GEXwQsoa2ks0GGGOllvL5jpETw6wHyKFtN/+6mw4Uvk5YBetFix4Um9nLP8jPG6emWXBoA56f6UMshu5zpP9AcKhSMTFeSWdKOdj5BbQ8xtao23r4PnxTKGPLjjDRDafLFJQs6jfsyNos9rJqLHguQbYW8bGrNv3nBhS81Si1rKHSP/paoYgvH/+FynjQo6ysCofM9C/2JxMoYmZGdRczZJvwSguzFe5JT2tQpmJonOlHgOes0xH7mU+qNLQOvb06mRRVbpHqTG0UJ1VToFqzqSMLVUS+vUtvS9/Cf6rNRLTOVI8MpCFz4sQWIm3V+l3U5j3aoh2hTJO2Eh+ZJNnZyhK54BoeQpzilTVB/vnhgWdTYZYEfN56QLK69XYYVdnLJwRqJkKuqInppYHKKdIUo3gHQHo1tqDBzmyAifGfjR7Sm3h+l4lPl4XfZUAQ7Xvp7gZBDWg5VMzj3O7ZD6NA0qdIQKAAhuTAGM9sKiEHu6OBPCVQ0A2q5w2RSoZfUKZYfRTYwL/l1uSlP9aInf3Xw8AoGB7GdSNa4ssqRp9v95brfhf8T8KQmcELDi0Txdcfmc8Apa2GoLBLigghsVYCy7BRV0hHN43Y/xMw9YBOv8xg1Jk6M7AY/t6mjH+vp6tunxDt2FjRVpQB+/TtwR0kGgfGPM+v9pBmHAC1/yl0VMFRQTmfDDpyuqQnFdO7PIHHd7o4Q6JTHZZ/1GoWxsWbj+AD9B/1ydafgJsYtsfbjPhU9uMdO3XyJX76onVvvuPjK3+5H/ZNVHLRDgX14s54v8NN0m71nIqW4eRe8n7ksv8/77aAXBGYLZU22P64/YcL5FAt3PYyFS4AaaVPGwMYRw8JrkoXTlQjEhDooHdsBc68VxDlWA/JKDu+R76P03IB5kk5iomcOM0t3EPO/L54477ZfZnoteq1kXPMqIEqkOlpIAHcoE3//7kJrU1YbQ4q7sNGDdXbDBdV0ECal5foa/Rp97QKIGSj0zUt9q4HP8JR2RtYcUf0rFb1RciwCIYE5lxSle+yclK84axeLQpVfF75ts3uOq/3Bxg0zhnW+WpaRUc7gx0ikSTHK9JBVv9yEQmJJ5EGwomC9adk9ZSd6H8aeq0m67XCFyNm2PK2hTjjqh7VV/1TSEggGrriq1GlKBKQvd6z7bdP2l/uv80GWuKNO135ZdtKcs2TzTWrNEm6Hg36pxuzFu3NhYEXHTVi5YBQJidSFFE008vVbmLkvP9kVFdzy1dcLawV+RjWQzvZES4xYwnjkm/lK7qlCgjBZSKghthLNZ8r+kP7Gtj56jm6XyaAMat6zGSdFyWOPh1+qLm3Qt3dX59HiHMiBNqb9n2xEzgTDs3D3LoGXBcYi9fzu1ZX1JyS0WWfaKndounUNdS+e3UDDYxE92AarMna7KDQ7eMbQ7dMaYkpbheHGo4sseLC/FkdBA4h/NxwJ8Oh326pYzkxsY1VcBI84/GmokEqkoCXcYgSPJucRyhr6V4u341ZCrB6EIJqnTm6KP09KeqQ6rHTwulu1WzCIDGED+ohgQ0Oc/RB/fpTDljqCAhxIQt993XQD7DnknZ6FJcnq16U/BtAb33tc6vemixZWm9HW8W2q6C23JDbIPuRcILbtfqgM1Btc02OC0bnXNztPe4JNBoQUEStuit63zRnmLYqtW8AjaxypMMDqq8qITxOK2a3L+u/HlISbi3vsB/Osu8f1aTCpqNu4FE9+lX7VpAW4b617VL/0eJhjnMLf13CKUsmOvpV6pN2c+bgnfoNW9M0m+0XFKP074demUmzutf4XtPeM38k1mpt385KiJUeP6gsMkXElGp3BC5+iRjO8JIERk7h5u0+hz78SdWJ/ImgOSa5iI5e7nKE1+eJfnBxagHr7RUCb426tHKJNDEOa3upz1A9Y5wbILEfGC5PzfCax8cmwE9btm3fex72E5nOkL+kNLCDAra734RM8VwEsFkem+1e/bucMhe9GT+XRvyJBKGJGRntdKzAmWglP8XdXqPu/i/VO1nHHahQLthbH7PJoX8NWrPczBh3Fdn74evslE2XKfodmYRQt789wOdLHzmsWnYIAGlU8S6bBXvyPjhx5kd8PST8F3WnqEbarWIcbvP9pPg01eFL5+23zWMRz8iUyBR5/1CkzLrP1aU2kJ5lv5hhIucsrQKY/kDJOEQDOJmDDfm6jUr8ax3sjezVu6JrTRn61Vj7pBtTVv9tLHO2egzr6tvdtw8sCje2r11bKZoytuQR4ByFrJ8rqh5SGQwpscpxK9BB20qqNpSlq05aH5GE5KkCGaDp1GV3rJodDMOHZNelO6oFpslYVF8N2QBPn1BrA4ntjyx74mZq5rvuZAEdOdswRVLxVvqK+qdMabwCOabbsw7tw0sAL4q0Zw/6XwrZxFC3C3ZHp4VqkcmZbLYkNAKOcKlYlMcRVIseemUAzrKMIaUaEOhqM0qjJx2yvruUYN2LX/7TsqKTA7oQmKg7qCOk99pP9N8d9LBXNAdU/6ACLVjAe3YZSsp0cS2CpwhXpE555sshbhiap+OMsyK2ZSEH3PmQmmH8OwysMDZllVSrZeVChsgJUmymmkc0vYWFKhHs0WUC1JyW/fEtuQ5mfVjt5YHlSABk0v+HFbVjrtlYvzlbFpZQa9/Tq99Pvtu5B9mP9S45ifdsXplQ4eKezbFrD1KKw6fIr+4/gcR9QPYzrJ0/GEp95s0foPZmm7V+Pif+b4Mpi3DVmHr0e/0wbPTzcrHT1o8ShxDrLK/Jx5t7lALbBQFyyuWZDKQ+WgvrE1x9Cq4t84GFVzl6/nDQ5cyp8DJyP49XVrtMr9jCENqjWZp/9tlmQKsUuMc46eDMf6OHTRgRAQAlflxFfdi13Gn0iBry2ZmvZUs/MMbkN2cTjgoHv2fOS8MaWqIFjZgKTlwuyo+k2TEwEUo7YvJKMVcnBO1kV0Kh6VVg1ZTJE3kYlqrllqBclEiLy/iZm0dowRuHARWQ6UQHNYggdKZMs+lVYyZBPrCIUWBOux8CuIbMbpb0mktZU9tkWhLOOavsP9CVkL2Czk79LTYdocpIu7lw/ZYdNzu64vh/HvCg+GRyXxDCdqs9NrOkZqalp5WYGU3o2w/hZ7+G5VI/qDQ4OsJxB92ShMGbIDfbM5TipO9zuyjn2t+/pCDMqh4IuBh5vhI3zH388ZS24AKIlcgm+2T6WfX2gKrzK9zQ5rneRhTw5/UH0+kUZyHXqn50rvclHbjhbX2wMEzBjWqCA1ZzJTxIDdySbmR2ync4+Vybkwm0pBawA6D2HW0PO/nqEcn4WYqkgNSZzhoWhIm/0p4Pt1nLLoswFdd34kSqKbEafDPHOEN2zyKmeQDCUjr1Vyyxl4+bNNoZsALEpDyq3iiaeahS91GPxCjmPngX37Ao5tgk459SWRWWUOhZ+F+KmfNb1XP5hctgEL1u43isJZ4iL30aR2rlfWrE2BifwgPSrgj9iIIdrdmSUBmSnNROqGuvYH0QetOpA/RV8rcj07DMw1tETOlJGUwLMNEn5VADspbgEbgmWAzyMrGosCTYBa1Tx2NWzbqosl7rL1dr+hTqxdF/Wkwzis397OXajWwEAST8XW2tditcVstZaz2+3V2Utcmx/hf435qmxnq+l+NkHK3tYJRAc2J4suJV0w1WwuUJCckjzHXUGpDJ6R3okDHLrp9Udq811nhhaFFU0OU75wtX56cZDXdozLOeCvGuKXtBoH8/DJT6DiZJKnWztwWX3eqP33EfS4MgUzXiNtWJC4pvSFIgCKSiLSO+gXPWNU6sOr0B/Z9k3b5gq7U6FneJ/rpZid4IY465rdemGvbhC2tSbhyNuxZmVFUBCHLM3zNYm2z5boIJ3B1N0f097gd9F00RTmwVN9GPh0qpLCc2cjGVU/usR9cO98TePlifcD7/KsOcK9AfJivT3NH0FSoUNdRuju8XGmOmS326k4DSsE7mFMspiZWrCmsc7l1puwEukwYVIYrQmVbV6nBnWAuZVCTSNgWdJnwI9YVPa/iROyeT8VHRsNuBSSgetcEGgCszsrzqn3Lj+fE3Xu2NgVdImMijTouyXZy9y8sXhOL9BJ2BHq//CIFCf3H3n6tYZyD5D6b2YBkC1Ki875JxtIBi0SxkPaN33lMe3MoNWI9zD5bZhF/qQbTCzE9ca4hFRu2hR5JEC3744uQS0pkeH+OP9T2tNL8vS+eBQ3GG6rZ0jfYn3+tVSufrJQ9LiFaeJGTQunZvCKsT+8peHro2TTkvkGKEPGuG2hr6oi7+30eP5DFTe3Uu/uoTjj67HjkbGbxdGwPIzxgR4SDIukIfFEOccBkSihItleDKhaRziKj115qFzJXknvJZ8LA3p/vUp3/flAYeMWe/P4u1QlsG6dDi9dUDo2UErNgr0SV7alNhIYj3o21adJRf6ZJbY22JKU5yhzKG82NmAZrBe6B+wvqdtVn2Nb05Dd7wEZuxWxfXQFZgcccq/tqt7uLkZbKbzeZeNyZ6GJJi6IrLjb6BwO+2co0xapYXY/ep7iR7E8dEQNSrnsD4+E6FOpeXYWDpp3VujO2Kc/OTIztKk98Qf+Pb/W7nWh9D+KkDfOdVp+KXPC5xlZuvklX4ImhmLXMYddzZ/mpJFQqOUu94dJBvxpLgzJVoz+fPN7dcSoJSuEXD511a59/ExXuOaJSQTNlZCOBYND20/z2326Ae5yv21PerfvaNaS0aaPOSULOYzx7K3O1djZxRsFe5eE12xvssAL/Dn1llGebyN8STDxmRmYesIUN36uXU4w9ZmtR2Nl6rOw6+UHM3Ea2PrduYMDmtdQpQ02C2H3B6q1iDks2SI1YcphozN836u+EI4IL+UiUYoNBeVHW9K5bgiF2ON8wOmJ7jMgcbczXa1fiWXRyeWbWmpCYMFfXa8bcIceajvp5f7m73WebJtQgFfE7BxemOge2AU+QZppACw1GIDW4VcLBnYiYjgMF+ZlhH3PzGFUzdE9Mq7NbQ9WQgOZEcnaFXJYkxOQAdwIHGWSjxrYovbx16oeyYNRE5Yoxcmc6wkkjXj7QECJwQSuf2gdToMlyfSyBIZqI7rm/AA6KgccZI8DxcVMdPcmMxNWsb0Gi6FiQkPRnaTSDeg2faqsBnCiJns+DaUvyuI5X/CaUPqScMxaV17c9edv3DCwRYpCHQq51GG2egP35wX27fPJ/xXIV9zFEGs0R26Z2Cfnm62r7E6QiQKFvPhMUc9Uno/s0ibRKhS+GWRAIFYhbxsclngT3zjYRfUHMWvb0E0Gp+54ksInrzxfrM2ASksKqrGFTOxY5AqBVLMpEP3kPUSE3ulRTSdISXvIDtp5uGiP3UvwRfm+RtkAgTs6PMGtTvN4wmTZBWxr2tF9boXtWs1WIHMdkvWFx1W/VhDocF8I4mZzysFdIu7oWYLU6CvgVcUMcCnybwm2oyzR6cybo6LBZKW8uWUOiCl3WF/d2dSCcYm8UMn2P7Znxqog/15cN7UjWgfhybAlY5qZUOpWNeqMi6TfnuEr+bL6SdBepPNA6Us7WmfMho6A6YHDyj84XtZH1URg4TTjTtKpaj0ed8yNpplT8/gJpXnxKZfZG6xy8jANSvn1tRfr0NNNLt8oMXwhYpRd8VfCGRB3IBe7/jFdFzPDD3mzSzmQhiG8Drt/wcwqqTYg/l7HDzZ/Ytd+QeeFqxd7MOXWDOpECkhXfNKhmg29xZql3eZ/B62uyIg0WmzLtNyXYYinG3vLHbO8EH0ye8y3IDwJHXuIhIcV+RlxciQNTsEjL3KRKi7ZgdDnbuh2oBzXryrzMKvdbRqcxF7KLa/xahDXUvIlfiY3zT8iQe5gM0GLbQ862I12bXSHVGk1KTIlu1LfBa4oKGHT+5ygURmDWSvVF+ZbPSFSEmnpZ2JZhC4ZEXqUUFyRK+/Roga11Tu1spZ/psBEJ1BggGKn2q3kdoWKbShYtnoYmsDlN4CCZ0ewzM3PbCldd7HqmSwxhVtnAFYPm5M15X0nf9ei4V9NHqNhkpmLbD9j/9zgmmzwctDdCgiP+VJFdoLQmuXJ9CKqFZawE/5rkH3ekIyxj9slF/Rubl2mffWnGPFz+EAMjQi0begE83uFrM2pPyBTA2UV4mYJ+D6mOs2C1RHkIkexRwSGHE6VL8ZfhY4vHW+kiIGNwtG0QLvntKeLzkN+e59kzsBhChZpGf63LZHdDToebB2AY1S+HUAZFlRhfssNRS1hfozhpMLSaQ94seE87ArYC4yrDTmsAssKd6+jEVV4bLijEHCiNFIOKLLX5xABkFqrg3ceNz56kbW8n3Rz/9rNZnp4ds/b3uQcO1VOPsur58l1bl9fNnXK30ew7Qz6N8rp8jiWDpKD4D1DwHv/v9dFrH6h9F/LpCBPugS26OVN+qquSYyJOinWg/Fd24a6gGsWz2vsi9synvljSQiAAcupCvlEA8xrNRQCTkm7g/zbNKn01tDNZSMS2NTaIJz60B9xq/EiS/o0xy/1eEHxnaW9c3ceLnTEXei4u21TjQiz3JAmFngZ4PJhNjI7NgWrdndEXAcZKDYfppPlZ7c+Kb0YhoQkGwhnsK3K4WohB7WP217mMdrff/kKHIw3fPXLlOsbV5NW2LjWEzthAMHki47iwELUbiJr8etoLIqHaYWizm2VxzJBgytB6l77Z4nE3dRhfdjgT0Yi07bjRrg5F/aKeM8AbOTpWNLdAtG224cq8QTHjRFyFA+kJ6CImtSfNyjoTbuooWB8w2Goyrei4SalPxt1w1xGPEK0xqHJGt6Onw4O6fnBT5VVhP6rd+uZYJtnk42xP0vWK/HH+QRlyBpMBlRhNnFb1u7r7YvbIp75qaFNQR+Tmu65TVzqtyOA5YVUjH+LWrpY/B6ZqDfbq+mwsY5KtObraUWNCVGGVOuvyKeowc5wJsLohAU2ZarILcNUGXkh0zKOkBwlI8xaq0tI1XOJYi7z36C5HrckAcpT4btYFwpml0Oa8DmkNak9xlNWfRtUoERnLbMpnGzzVRvjogJlhnFM0DgnoP+6Uz3t8DmTdgva5s1JCJFCpjw9fBGv5XTXpXJXstFKynE4LEIVM5YvFIdYRVL0baMrPfMkE2/wsGprPGHM07Xj3k1FXlmRC2JzHReFFSB26Hlk/XMNhHFRTi1Uxaz+/aLTPBWQSerBvniUh2XyzPddQVZ8AR46Ss7476jy38K/cfrGqRWVrvCqIDKqFu/yrbPSSZI3dsH3sILVj7xsAqWmjn31LhxoYPGPEouGun0it4HDTpIeUBgdqPCtVQvCMXwkoy8jaC7OjpoWmuKB5B6W4IJVHXrDJVKa1N7fSe9lGjMB0fVoNBhzjKt8zvj2UzaqUFokw4Ze3JDys0javVc7fNcz2J/uhaMOWbNypUiaLz8O8EPWW1f85pCnwB5TgoXVfDZz9aU5EvN++aOgXEs+82dBcPAAW50HkTIf2JUe1scZ1eg7PcEnILL3lq4IXkoREtsB12PBAyH0p1BP7FD/4PcXnZTseMlZAo9Buc9f+CwwV0WKDda5C+9zQnh793J0/VMYkHJCAyg0GxXvgS/Chq2otFSSgIKCVYHSQgOSBJaOfuQuGS19esucEjveWtb16e/xYPlHyD6oeUfNvpoIJYQRUgiPjoWqwpHe0kigBb1AClRV9sPVtwTLxzfAHq6mR4RVPubn2ffheZKKEhWRJtqymOsNkwycpNW/HlC0bUcQVlHD+429jSs/stCtoFYw7BfWfgiOTO7+6w9putbgVH/Zr5byfFYqHxSKXm8Ta7G4W1sL7i/IbQ5/EmKW3N9Tvm8xUVBDe8xBaLxLA+aA+YllUKW3wZWQDtC5H+kThg0LZilhxuuTbWsvS8OzyrNe1kIsiI7A03Dt0FClKB3irK5/Ps6R2JkeK9foCUt323mHLB7Uj3IPHlyia3gkex5eEtmBNsbXoH5MvdE8+Ol0oMemDa4xloOw3IEZ0iuoS4evglx1D2buoQ2084hW9Mcb/dEHw3aWdnFLv6ehZJvFN0zzqNGTa/NxhjCcSSSKdxpefRjaS2Aj1xtsRzqfVittFiq+FukUh9/oIpKvq42GpqRgfIAfxF5ISez5CyfdLZaT6Mrp+GfdBK+xkYe8d7d6aHgEfE75HdojXdfAZiQyKbnokctngtUs7SUW+Ml5SRtbwGRKZFwurp944GUrK/pWr0+p266zXMrQDZbM8SqpyPvXjep7sbcqdgVkCgsPpCHbK4wv+dIUUk+jX5wRyXVRyn9XdmoUA8Rauzi3AL5P0/U4PN/hK+0ys+PMx+qIQNi8z8PIyHv/Tl2AsjkYvsaRN0I78RBl3S2LLjefj0cQKLnvvUp5zO6kMkJh3vk+lZZSdjhNnU4Kob9NpwRFvWi1elLvnSrmczaEs+zvbL0j1tk23pb6CswxS8MoQGuP4TbVAqGFtkIkYo1c0tvkaR38zSVGZ3N8M1DS1v8gfxJATqKzXEFf9VE2o0/FOPCeTXe46T9rUtZ9Z7Pv19HuWn9osOowbeYsin5BxwmYG+amhQ4+BJW5ShUVbMLnsrV0OzBWwuiu8zCo7D5epDNmgU1wT1BqF947PtrjjGKDTEFtPONsOd212ORO3/vWrJi2bl/bDZFreaxJZYiHVXc/bDiidiqP6CBR1aLoDS13ewNL9RsPf9o1x8TTux8sa9D8Uca1OeTzobBQJ7vWmypphpT3FVekDcJ9YwU3BJAbLqP3stJzcbAnhoBsaN6U7nL+EK296yI92+NpEtvLTA/b2yDG5Ykad+6eEvSvRNJxq9dzt9XquOqHHkHPoaRrKcY8S0TcrJabt8/8SqYZV8ubfo5pNG3bicNv6QEWPkvf1GDXhiXTLVhUqQHXzhtBLZg5cONz1kz3C0e2XsbiR6DAVuOQ7osJEmOkACx3iX6iPC2Gdm+snicJ+LIrT0c/Gw1xbilyesjtkedxdLVDLLowMejnhIEss4GTMcUuNnj5s+3xkaunJaQDe5aLf5gLIapTW/UuARzhk46skoNgRMVlAqkid3nazpxruE/35uvFmJIaM+QHBCUz6a1O8LH8lUylyvOzm5jMr9a+RNk1t9IPHoVnJcMzQEXOn2QIeTqnHAperNZzftTUxjyYoFsYSE8zLB0G7MrFGJuV+KFZu4PMfq+X19HDgFRmeRPrjPS1N1tpy+f9FAkCpr92oPSFVkI5/IGtl0I8q1Y0sSC1WHkbOX+fxMHSCua7cXyIlHf9o9zxSNtVLIeJClTvTU/ryPC7Bx3Mm6phrOJ8okexUeRSnSUIBNk98EDlcJcRgZ9xYcJmsboyIeBCLhGdzGxv9ND6kpckalePk3SrZ7QrZojvve5VcTg+HOruO8eRkCnHP8mKu8pMjxifyDyulRAKNSrbYDFLsut0UEGrCbs6rP6F3JO/uqZKMybREqQvKpUHtlMIIc9v/4xuFnApqMmhX51AptAfRk/BpZeWuq0LShw+YTY5sOFlu8VijvGoP5vrQQH34zT5eXVLQzBxXY7DDO9fYbKNMSpUivLkhqMngugHTAYMR3jttVKXFGQdfl6WsD4jG+DXLrRFTnMlVxOpjiMIcHFr7oiaH0OaPLNpfHs/0xaG2nczBxeM0oKPi8BEV2viG2DJ0wZCoLynFBTFZEassIrCy7P/K5JFLaZEkiTBbObLhUrnFvaCCG4trX/5xIqSpI+bTusagFpXDcH+DzlrbHeCMeYC0fEzyVWDcV0fcfGds2HJy8To6Y165JTCxyRskGHDEsJmjxEaibJCiLzVb158pS3gcEqTR6SUT9xnNZAQjVzdV6ubj2uMw927TUsOzGaryc5WXVwOdNZJxm4cs7NmS+8Hvndr9wR2aTPqauhRekjqnNOf47TEuBqFhelTobpTyBel5X53FB+rg2IWu+IQ/rhKRe5nsHRHf0oZ9xhGtczGqCC6xkTJmmL8pMll2RF1e32c9HSKH/W/gXNu7ukLYpVkk7wrjFjrjo6nMzc99pvVbyvwqpZfGkDVnArnQ6G2A9yQHn8BroPir4+vP7eFLvpkw7g71UqCQ5K5U7JJYz6HrS6ms4mfW0iX/t5dEPTRyQk/AxAcGvZm3qsNYUOJxN0YYv63+eEUh4MLL7mgr/DVVqrMKjllDXakq+Ik5ZKaR96uHT3K4Fomwxnk32H25f0gU/XM9qQy8Xvr6p/EgV/n+qfGJ6PzxapgvM7cSJvv3//6vz8cqbeMQa+bt0NFGPwZFGiYTx39/qnhT5OT1x0Nv/MhEnuGegJ36aSAL3pgkBDm1NDlOWhgUx401LqQm94HcQT/ub0SLVQVgKBrAnyyB+La63H/7mg/U/4O8NpPh85a8pfP6lkwlv7nbkA10lQ/1kFq/IeFG19WD+83kAf+q63o0gtsScVNBc+Hx8FxNAHTRQC354DoW51xZr+W0/G1jBun27xAUYvblkoy1zPIx1B2puU+h/304eu3v/nKrVM9rSTp5ShJ3Cy2Po/Jpg1ZEeDxIUqZ0aWAQ6yriiC0cJf0hlQaI+rI2MXRBNzj+w02NMVJ/iIgpNbWVPOVhJju7s+h/MlwM033mPoKVWgIXQLZ2j34Rl1hgJSXG2q8eNKAlmr/P8Ei14CUwlAw1+MxMfAC+e0fOF9pEP2Y6yd1C5017NEDfn/8ut/rL8d9odSLuyd1aXJp9UH/zivXurV4Sxu11EC8iPcxWFyVylb9nKXns4hMjoIdNPkLMd+wnFROnxkErV3ktRTOaXiotkmBn3erVlk+2WDCRImSB3ngqeY2++qeLMySiUrn+J12S6iZZtYgz9h99G3wq2QrORAkGnkxYwvVP6pirMZfwT7JHnlQHpYgCu2ayhSF10G5++vnb6+o4UyItTRYfizygk3CWGP8w2e7YDea1UZH5StXtWuVsefaOq5f0ISuuGMhSXMTTi0iin6cqBR/JFGOF+N7vfjVrS5PMtyPF47LqUhRdHzlK1HOW6tT19QKiBI0Omm2IDHvX4Igo14jekbyvyUjVGn+HhJZpi74N8HH2682y9bgI2d/MJ8n9WmZ3W3z9+XvNwB/0qiXJon/2ojntjl/HBsynK/VMN4V/6VpKxf0jlnRG4jy/B1N3wRCdu6rd49vSnrdFr8HgEm8GsnO+zTYqB5Ose+JZU9PnEoIROqpuPYf4Q12w6vVqtBf69Yxh+O9s4RHYPEzABzZo39SeGPOF5TClh8naZl6j0oaE/jqeaXUMAT51tFj+gfDu5CCG3pISPY/PauFPSmGMRJP5f+v03E2mkbc/sw/TzkL6LuQj0TofkGplceH2vDlTfuq5JOkJqC3FjVsh3TeNp+pzwun7M35tKiWGjHda4DRlG4181Hl1oCs8kjV7GacNm9yTQ86w5sZbm88+po0IxC9/LO29o8EIjFpMaTDwEtUPZk1LZnjDCKW2712F3V4a+B7xruMoOpJ3nsHvuCB1HnG3DFIp7/s3SD4RdHLxMmb7yTzgT7m3rAFkyf3dBO+DwNl22M/b53WKm7XRvPfTGLY/kc8oe6AEE30OGR1fQfgeQsi2g2jCPzdY3booklBXZ+G0XCmK+rWmonLDzPNpHBpI52J4pWnTF2E9oaUFJcHo1slPL3yWxPdD+tsRf5upYidCpGWjRNIf667rO22QY+OdKkJLrKS0mmAdM1BG2OW4GvlWFxv6DBI1D0q0cJURIl8z8rXvO4PDqI2vT27hvlOltYjADMjgZJAi5cL9pfFMb5yUK+oTAj9D/qUbSSIRwW0muTuvv6toucVZvs/k+9ntKMkWbko7l6hkrlbc9HM/X05uN78skP3PGYbmB8xET5Zgof62bv2hoQ/m3Wf0nflyp5JFdYz36snt8vlvv0fsj+LrDMUOe5gv32fWbgrLULSKkZ0FGhkSkTyGn8WRDPQNfyNhdnCxH2n1nMfMDLxVP5+ba0XZiqIEgjfEb90v5U59kvX9qJ7p7K2G6MP1Ur8On2paxk559qUJdxO8Sf6SSHH50JugiwzWes0QEkdVdx2TrZF6ROi9+nDU51JvSGHaLf4l602m/zuWhdAU9scjLND3JZRCI08EXY3wv9NKm/sf+sI8f9R3H+2p+dnSfMbfjo3b+SdM//0KSBO4qxbm3OtPkyVhZSTJlRtCcK9IyUvC1yQqi90ZkbMmFVImeseATVoFzlYQo/wLrAfkRNOF3C/I46S4skcg5XQIXp5QvlFpWdNNSzrvoxFLOiP8PBM6iBdT8sY7cMmnplSO2GyjS97QsIks/UGb6GU9OVOBnp17+COG2ushI51lf05jh7ctA84YVgLA+smBJe226txlY+cdQA3qOhI7ucuxqT0xivZEibXSIzrEWkkdPfwVdA2Lw/VKEAjRNn7o4xpTW2ptIZyAbP6eNE8fjl6b5N1y4EK9eu0A60kJWVzY4/VACXjcuVMuMn1XVfnsQDcMX9yB/O/Y3QkLizquHEdMdS9h+qRNkA3ktCl/NHxJx4C01425xp7SCmAdDbpA/u0S5jZIpZof4pHOz6tl9aG07Ah5L2hjElTHTQ46I2qU8rsrX3lMt5Qm67Us+193u32P5VOktLUFmrboN1DfU7gZiW06+JQE3w34nopP5SLBEVx2g+9sqHzsacCA2drWeI6s8UwOSspIyYbTHUmb0FNoOgtSS3qZzzDAwgmzC9wekRAkV/UTTKOsjzo+GDNPiGY1DkCJ4lHH3Nr1Z7TqGoahYsFxRbzu6ARtDbTujC6EFAc0xvkEh2r8+lW5mco1NN86j7eNHepyNwmr+ayn5OS6z2LX2APWqOdHes1dGhJQ1atVXyLZdsvtV0faj18yLxeUYkZGm79oKmnzz0Xs2R9GEWQoJH6Ith82NAVUfLFOslTyUeUwugjYevvHo+2cSZNl1wVybExSOo8eUeu+/1BL98yp+VFLTXGnaaRNx0NMV/bEbgHQYSFgVP/bf//NajCbRcKAhMiFKX95OMqxg3wtb2iKRUJyvhqQi1rQAF0lXIIRGDV48MtvCv+9mpJJNxcRGBkK8Yk3Hir3Kc/wGE/TGanKYLjoMQMLYbN0gHx5r7LO6VIbsVqJnWw0MgQPKCABNcfX0n71pIpIoPJejcZfrM/MIXptHO17wTBWN9c6ZZHI+HSpxfGB/HRsm9EexPKUrGhgn+kMCPveWF55pSl8Kd6KbkD1SVmfDQmYRc0eNbVWGcKVemvEx/dTd6GsDmb4tL2FXGNun84b5+blocjQeh8gRamMYp02AwPoL0FRrCt0+Rq3t88fxAZXeOtoyXx/j1vcE/N4JJ9ZzfITQOs7lKKIv385eSSPCOCa5KDyHuDfc4IKSjOHRSI0j3t7I05Rphi7jjOvn2KSheex/WIOKsea2QhibuEzCvFUMpgtmo7TdUKxNIb95YFBwfmB1mb5CpxKsOjmNF8wRhSVpKqCOeIwBhrPYicCI7d4eMA96E6HxubiKlTpyk+GKZbhtbBXwi0POqL5sf6AsifjsClHX/CRqy7oGEI8tISA8/EHt2M0sF6wlOFv8naXgyOTnePUIIEqpup1uxUogVIX19B+/t4vqX1gsU4/lzhVSB9fS9t2KotZ63f6nVvsrLLrtQgG7POcXkLqIFRO0bMUg6NsD9Zbi48Uxcz1Hx3C0cKqZgGfFhzXGOpYKWy/SLcqNmoN0S+fjnHqTiCyQTbE396phCIr4glv9BKnnq12RznNAdc/hJkQTdIJaLPrpItVJt9YBh2lFDz7mmPjRKQ34zq8yW6/Lz/6RWzWyi9EKIE60rCzH58uGSdDkYX9jWrlcR5KoMpUZlj19qGDoG6Ky7olROqoi3gI62EszNVXCRdCAqpWLmCCsEqNGPVq9bvlqE5zd61/CpBDftOy19o94CYocXCqBB/AzzBdqz5kqN6pyL9U1HlSdR6ELdCNSZB//0DU2QitbE808dm44oC/OIFtrs+tkh4Wa3UpaAvXWGgXDPBFcyzMS91ZQAlzDx07gxKSs2MmLL2sVnqGJ+tn8yH40OLI71uexWOzgJT8ZtAp3BjJIZl4Q8uBunG4yOe0yIgEKp6iVBwje42D1LUJcJGwZqfsNzkkIL+f4KynTRXsSmjhfNuU4HdJ5SABJVMVivclKIHaUgl8XzJ1V8yhKZZJEDnGZP5z/G2ZSZkFxNzMLr9nBPPoG1OeFqHOVqfwBqC81qSoDwdb5P+IzRjswBX9UdTsRdtbw8qxCA6s0AvF526KVszW//1NxPepFyke58L7/D6kIeNo4+o4ZPaP3UuKt38A8rBAN3XumCrRvKFcYVTUivQpnb6dkB2rbkvYOl/EZxYyhBeaxrjCp0s058fR6WHTBAk2zTFFZ/aSpdioUX+kLWmwusxGfxJSlZ7x6suYWDeunR0XoKur2k9pwax25c9kQbstYLUFspCi1DdVRxmyLzD0sV5sQC25K3JUmEhAcoqubTMLNCcE3Typhrq0TmsX3HsJ9PAKktIJjXQJ4mbrLXDxYZGnRVGTVm1nmxtwBcqIRnGOrAMdo1jVRg0VLFblpH77VlkDLQpXxdmz+Fcb5fF3+DrSsEph4O/dkYMSaGwBmZRdZ+uP06yNqT5MDcydrWHnX/390yKr/Ot8s1mbZfARx1J8ML5IInCnfGWWVCapRPqur78f4BUpf8qlNTBWEdWbwQS1aK/YFlSU60zFYLqU/t7scXzmN1tjm85VGCTcvmb7N847NCSg1EsXZlhEArXNcV6KiqsbNWUVWOnBirAFSclDw3v/UtpEcb/BRP/c7u9dwqnDFqPnHowGqdNiXGxqN521+ssyObuX3pBK8YcOUpCAdCNPMCeGBLRUqjvClsYO7Tv7WlxR/vIeNpEA68+o36R8Cjko3eWjFRO4oJkHcoDd8x5puD0fclGeS8wuRQnUJ/1LTS0z+fl72XrHMshAVLhKwvD6NB3GLrCB8d9hIgzBRfj9h/jC15rCZzQlFb5Byd+XtN45eCyH61p7am0tanu166OePmWqCD6bxxMtcUwk98ZSSQBVQQJqvn21cAgqkZyZZPtSLVHiMwG1SISY0ZTzzhyNt3mh/Wa1x0XLhkqYl8CP6AajcHJTdejsJMc2YRzBOycXHucMWUVp0h16V34qDt+mFuAJB+SUKPl1259oNtIRshsy/fsEepJEFn2gd9d0/J90jP85VDBHc8/JheRr/Hzm8Wx84B8P8Hy1s16mtLKHDGdAuzmrKiDLdW15XDxxRQYqVutGA/n+qchkcXfz/Mvv1jGc/n6O/g8lipiJS77LPd5lnhb+k1Xe1z2Y5NFO/OW7nC9rAPa3dmfK43oepqBdnEs8k2bBvOa+yRPOz1hERqp4kKfcUCCABNQuz+3cV89oYK3hgwAJCHrcA2L3Wl/5Gv/+cRPKst0WDvzprmgjtKyDB0TCmPwXPEryxx4pymgyb9/BEy9CiXloBN6AYFGD+cQPulfXJyADvGMNnnWRWwNbbRXs9vuF0VBNpNwx8t8JdzsXhoqED2sfF5ie98b2Io4gXp2lzba0O70qSfufiDNyWg1sQo99+viNNvolu2FKJ7/14XER1G40d/6o/rTrO0PgJbBZLDL5CMbFzPdjR5VsL70RdruYq0TXw4Gmt+yDrzVGBunFXJy+QfMnFzYVcTH6UIr7ptR/xkXv6A/DuTjph2Tvz73z48F2MEw8s30ou+MOwpEQy2kPe8o+6FpOFJtcxMUMUK27MVNL186pBbYJ8QlcKsSJjvaFFjZpqurDMPXR7CXmzirZoEptv36s2jp5xlcvGK9WR/eX1/4+oHlLIP4VKfNsg1BFPtP8K3Cw8hLQJG6lLStaJIyF7uiN5+M/vLfpaIAXnxwbWJxiibVFGY3SdAF37s7/hYz+BqEK3m/69QNWxzUoUKzevmaFewQFO70IkDHZ6RRHEfImHsdId9HGSrWRv6NDLBQu/F0kfV5AtPDMbfrwgNerigm0qOU353O95+AjksZ7nPeHKVv9VcR3bI0zax4B/uI6cgT6K/zaHJVgR3Dgq570fu+akvAkd1hRM3BA7RINmAa/kJ+jp5jiV8QPJCE/+MJCgl+0cC+8PyWzbb4HSye94kkFQfn1BqaoUfXt3jaRpn7XIVSKrqp31nZiUN/A2MCkX88nb8jD2nfOwY0X/DXOumt+FYIRmA8npM36r+O3aci/3XVIB5d1Fsc/TrEkmTByJfqei7VTwA33RbE6i+I3rVzUePbjZNFa7Z2TFdRRObfsszInuc1641vwM7e1eTVhNKjmNBxS03+8roVdHOYaGmPgx0yZxKUNRmjVQW5X0OJiuXfo20XJOPtACnIVk59K8DeUV2ViISztZpZVIxl0EFZalv/aQt1UKGUYGw/ExWxZxKXEj8/z/aQGX/FgwG8p6AyYB90h/9gYHkhE0m5GeSUasEa0Vl93PqwerPa4WYkRch8lmWRfTEW0mBwsRwmU+nIB/XWWPYnoUp5X3joz+lB7JJ6L/kAvaJYRih4RNJbReO1znHYOrpROk7CXvahvjaKRGMQtITTFoJ0rgt/RoZ7GgGa65BkVv4BDlBHd9F48dnGFAqqKnGqOLtPIY2fd6ui/HtGDOsW1EtPVBftRTBkV6KKBS7vBD0kNTJvf11Lp8C8aV8YsQ4H2Q7pMaJpBSRpApwml/hX1CfBdOt0a9Gz5KJ7UwRm50gN+4SbV46Zh1KtpCnvrhMpgS9Aw6Aqi4yPBXktwkNDAM3XiqN5h6wDKkaBhhS84xbS3+pyDYLCmor14OCFOD5F7Keko93QKch2Tn0lP6nxmcAbuT8RRZnk1mmYIy43ulcA9ruHlmnAG3SAkilF/mnq35AbKshdv74w/59Z+89pfiUz/lrl9VScjRKkaKP4KjeewBwDjt+b3j8oWRkhIyaDn+x+2rfmemA2nZk8j3DDlmsdi6vp7h97fsBEQuVzVpfnvzsIh6DcjdwUPdk/BGxgltnHzcLBrrfejjE9idXFknLVK52ETCVQCCbGMTCRWNx+2wBZdjWGciWnSrnC61StxMCw9SECpXiSjgH1pIWM/vYu6GmQspSyXMV8LRAE+KFXzYP6u2K36TMaZJzoHeS6oSpCV45wN/lnBydlDGUNw3wPXBvArsjiAnUpzPl1wLemqqdrTtMwmdEJ3TNCOYwckV8P+qWv3YOwTdWoRsqiJQi34ENUKif7CC7u1o0T3vuIIXFLux1KBT8A/tuS+mJqzjBBxt/miyG/pFAtCkfzACNuyFNWH3/N4v3GZGwNZpetqjgApLMxfz7wJWfJbfzO7DgYooWL1F0ZL8+U68oI3WpUWsY95zFSMCfxGJNRbLM0el6WxzeTxNZtNTW63uelaiFHflI4I68IQYmlJufj17YBz+66AL+kDhvvTe3Qx5LFiX54YSp/TFPwvpqmTCRarnwAyPs3N/keIQtIrVRjCLkIf4tgGD4j8B5kimdL2stPQ9HCy74I/tCgyn2C/EEQ3QMmwojQsbVMmXgIixIYo8mp+rB7T8WR3CY1l/gO6WChERsM48g+9A7cXCH3QtFi8EfGeYIpGyL2+oEYqDuDIrwn9uQ4JKtGhHQvlgMnaQo1rKC/gYs6wDPEG7o208Bt6o7EoshTIBOlwMopb0cI8sAJ0AZB7vmWc3lptczibpmt7dYZ6JKmqrRHVqHOdTS3lau0xhr87v6yeOHbZDtejknb1K8RpyNOIewG/Rr9xp9ZjSzVrnXW9K/pa8ic2LOg2Gxxwg3rNtthNBTH81uUy+XfRYUpMQxemRQtwTdAA7L0ZvaopRwoFCVhYxNKidsLtd7eDsA917BGtR7xKuCohLy0srpAApppPULXrYz1lFgizZ6ThAb0K05pd6U6N29OoNcQ0GnUi5TYUerS1Fi2cfMdiuDZd6ziQ5DQXnewwa2VRFqzHhHoWZA3LgC3t/jf3ad26YLXcjjfbjN0hv36heuxCbSkHiiJ+QVeLfwxa4xBX5NIBjlSZMFrVIS1VgFJuE/9fP/66VzJQ9Zea/FNFPUOqnwWnRLAuZdzV0mK8pT7XjzWlkF2tzcgttbnV0CBptmUoY5s3SQrvFU9tH8TcEhoAvJCA9ju5dH9EVOGbrO8gvbrQhzKZBrriuQMlUE0hwenIEYAVO+yPTTSucrcLanWh0y7vN6uQDZCb0pCOJjK1foOk1pEORHz+4dCyvKaivFgmkUCXYhG4b9QE8AW3PiVG3WQcidI4yMaJFhUXDyi9RSpG5Lnx1kCPWhKVlMBDSFoD7tMHxetVcmk0YmbLT+Y5lFGl3VBdpwMaC/jrD6ohAeVT9FY/gYIEtJYf1W786GFEWmn2YKAR9qAYhvqHgHPAE6zM6D8uPouD/JxytbaMEcaqaQGevMhC1qPCVu4m4gbGo2VHbOLQSW2qpwaLBVrCgsPdMAy5mSJSNS5va8Es9Y0ahz4q/UEyC8gV6wNKacRgM9XW652+gks3EAurtxcOn4wmiJhS11YTt/Zx12NIZdGVjWo7nEST6pSm/NYdXxsYmgLclMdNluYzZlmevotglXYStu3dFoR9qP0I3A8TWYZq98qRKQaERS30rNbdLxN/obc3XC214GZVzGa2ZdrUbrxJr8/qHbZsje2e8tHKTNjGS6+VIVrcZJLjqF4ieSbfbdKjcb5c6xdOyGyJxgRwTu0NaSQpxGLKNGgcaMGpTXPesuFro+kijNTdV57tWM5dt+M+3sBD8V6Z0ZZ9/Y2+jVIHiInUgV73SCziHhxwh4LLPc6haNQ1vNxzU2z4qractO8Fk6WW1+YLiAZ+B+oogertz9Ai/n90971Vhv1p+jxxNr2WNIIE9Ll/ui4CZ2pycMLTpWVpBgXQ9yH/wAPiCR1awM+cScmATfVORnQeXysWFdV0gJlhWIs4L7ARePHHlVg6OH+jdKfZdTTEf1mcBPZBy3KkD/GdZIratAqMO6t3JTMB2YN1VYzuqKJaJui+ZBIcXOprM/66z5SbS9lCD0zfbfGqgXIsXVL9hvEc3kCQnp2XmkFbYV1WMAJogxseFqxoBLgIADmy4Q22uJjJjBa2FA9WS65qZVNakpbHlmd6dmswTK5jdxA/3n9ZGOg6SXyFES5JH5BmNpw4oQ8zZ5q1XmeTzzIew3STDV0bU8pLdXZDLXm0z7o9K0k4bg/JFMKw0y7GJdTvTPoFpPZ/sNba/WqjhpQnCAUR7IZRhCDz18+DaJ/E9jiy3xixDIKM2nqU8TIe23n1lVlnwVjcMrPpRKotIQ8Y1KjehtYtR3xYm8lcrbe4ahtcX1bE6gtuoyh/w+Fy+M3ao0F3TIZrDjk9TSm+whgS1XAEsuWl4PBu7/aPjX5jvKB0etu8tuEYbphu6t+UWV7qJSG0oikdbYfGHD7BiD0olyPO6hZFJdT/G1zsRTDGy99LOu03um40XlSiYT35DP3giAhF+dBouOjfWjQuUH5T41s5ge6XXBKzNG080XLKVx8VIh2N0LwlbCEb6wg+XysBLMMtO3VZei0UPWyx3KPN1OmE0btokh6MZDhJLpcZiSS5SUDFpLBtE7SrFaPHeN5MaEOML0/8RTvodvX86u9NagoGSmc+ZZ61qYWTVAYvTzwA151yu+7U6toKv8+FqHvoL2cIyIVILY7ZO3VFYNxmzuTbVsV0pcVx2x60D12iVNI0Ckm1tJiLyTZ8L6G3SOSVAfQAnPLaEfKkRnlmBui3SQ7RCIEIH8iVj4sRAtGTtE/Y3avEmPthk5CoRq+3oQVYhOGhb0LX48CxBWfw5zAYUWc2tMjBRegcFm8swmSyS+QbV0wUyb/Sm361s5uGEXigaZbC97dHpA3xBdmLotkgc5f3utYZtCAOV9BsQBobPMf0XHh7uypfzbvpI7n8b4MCY9JzP4JvgHcNBKgG/MOKrMegX1xD+dpXLU6KiyM3HFnrQHsh2UbcABXThZyweDpoRMCaPZ8vlNNaalWxhPX9L7/8rVaxD5gjx4Scit9fRg2ZOKLfdfLzCvL6vft/U+pLD5RWCZf77PdgwsJIGaQMIgabB7VbNI31dj+IcJDyabJ8A++mSUp6uc75MC0ifgqmC/9Xg2WLuIkOVd+tzdIiCkKQ0IajHsvcUDteh/gA35Ra8Bddzf4G2XSuZpyzUsvxa4h9KLpr4Ej9byXXNJi5koMHEGmuLaW2VvWhi34StMrTukbJYYbLkfcjLquqMuDuB6ACWGV86HbYsJ3hGLfKCIvgHDYLt72wYsKmGmejWf10FQGLXndcx1lsxy6vGay4MKT52wEougy1KKJvl+B6VI4Mq5JpNBQyTmN6f/1b5VP205rZ5eeUzEWWY45WWjUNiM1M3+z57vVwIx2K4IGWZK3kMJBbzBrOl4XRXw3lkmM2/VDJtpBGz37Tf30VKM3laBtTxU9+o9WQbK2NjQ3T6LhhaCTzu50UXe4EGX+z0T1Yn3wr7WI0GTwaSets8x81KQHluv/pdi5SzubwKyCKWcDrdNLpOu8Mk2AjzBLX0UFjm7HjPF0lbJO1++tXTJSB+udBERW/zkXNz6BiLqLMZ5PPYFu370ZZDkMPD0INT2mAZvInxYhAD9EDQADVtVICtkmCDYwuxpmNCjqbUcR8u/XFI0VfBn+zyxmBWaxbm7m0/ATvu9qQoLnMbEi+Xd4o12d/Amh0tXFP8xOVohoqEcF5GN6o2QxNAPnRjYp/VKQwKuR6owfNBv3GnhsSLZdj16MEBiylQVOegb9R5hGKUJcJYHYJUbSBfy8joI2j/lVNXlX/CV9T50HzAFEzYkWa3/aXUY6LkiT8p5angUIx+2mlmgskthFLH/F5f76QVEl6OUuxIPrwDxQGOUtFvU5/Q+SzILhLfZWKMqjPkdS5sqHU/I0d2juofhkWwGowNMBe9vkHMurEhzTciaksTrLKkK21K/3sRZvh/Mbg2+NmwiqkXBaf5KUqePQdk9UG2ZyhA1cMmyxuP+38DvGTfGJCKZOTrNJn6+yKAHvRZjx30IdlW+Bj+AIHkrrN9rmzvlUFopWgey+9E5mJVFfX6C4ujbkyWdIgTk6L1k+SFJ9q9iihVTfu6pjqfeaiTzqzhPgSkebcDdlgSSHaPRNpCiEOGwFW2EPlSEJj+p4FqEIODkblCmLmZwQyJFML0jfD4Rmg4PxQcU0BBNLNgoM9aEbzPx8fpKIZiLuKlkIeD5aiC2RLGQH00SMUD0gWLavzqnf/njqtf4ZSX1Vz1XhnomQRT8IePsQYSbLFhbAs6lO4DCzfevB7oeJO1jQd3c8gH9RwJpYyOXESHNc6JFcqtNxXP9p7Q8nyYfAccx9mTn3O6DzY/L3qf8+fKjaeNkPfwe+F8q3MpTp6ik45qOFOKGVwMeikH7ZXX9i37pwq9AAw3YwOrwC/+Q+WtIPg38233xbI8vwwIO3NQP0o/m9m96UKGOCcTMUjeLgvYxGhIg7siWh520GhyDYL4yoI0VOQnAqgnZO7zv7Kp12NKjkQc+s4LAjQbykv5oztTclbJp/NbtEx0Ypq5OejbOJau8BLBSdxzw5p0X6mU1ZU3zLq2Km3CJrd6p1LVpfFNNjtzsY8qY78liLfYmZm3hKVA8RV8Er0lLLAbGGlnxK1AaXRjXa7owHweFrMDzVPDItJZjIWdr0za1bstUA6yUIKS7rWmx8G0Mla88OXTIAUER52Wk6Wq5ccAFaWjGXXsxKg7EQeeogMLGnw+8pzFV95MAJTP4UgH2/N/XjylG8SGS0gDz5VYwTmu8omchJNSxpIDHhjP4iOQqty2Fd9C0R9DZE8rCX/kymTb+dirUg+/Jpqlu+9qiByE43ZT6I8kNZhWWJgKOPtGiLxWu5aejO17q1OZiOIimeVGMHFDqaRoUg4tybdi73UZnrPizOQwCwxMMGSqaUxjXa7syFPqmUM/7YQ7ekvfBpaoSG+EfA9H9Zwqtou4znqhwYPPk1LJTKTnippVm8E/45vAkipDgCXivOhHqM89Pyx8RpfeS7zY0/BZvnUwGFk5XyxevV3eYwsluGZIO4sP2ZxcxOEa58Ep4/PnRin9Ua+V1e9yXb0M6hkZOV9peTu5/hV4FM17TPo+ZhJ5CYK1p09j/JARt1upoGpiLeywBjQ67halOuNiGdmTwm+8F/S696uozCLJDBfHk/evKt5SFhANpNx1HV6zBjXqWt6spkUFnYNm3cD6GSJWGZL1ASkCC/5TwcTOW7X7LAYKYCl52bGT/cVcTF+oH++CgS5FTP2Z2cfm8ktB8ni8otOCtJnUNNS4ALhWyzuMIJgRWs4SDKnfHmcciQZPkUBdiSEAumxn9jxtkoOkUv6F+voNP6F9gCqSkWJAXy5+kL/Cm4pf69WXaG6qRoeQmympqf9ZZQHxAGJ4MnlaSAgYfU2U9qhn/BOGoaSo7DHltpWBgrbAb9Zjy8N44eex4tbyG13dWGkbAs88R9zAtrHi8qAZ+0lbzI/xb4usAU2rGxYjbRshYHQuLJxFiCqi32N9f7/QB5XilyPlvSxrzPvQctgf7qhzthqan7KX0pdr6SqzceXhW5ymQgHcEICuqfHly2RfHzZiC0I0IlbKBYosBT8lkVEooAEkgHMk4AEMOgA/qzy4SJJ+f9ag3VhBGKH2grK5FfJRiHNyn7xuiSB/A20fZ99Ri0XiQNmv29oBI2khhLO9bHqwMRavFqToh3Rl8PDfTxDblNS/rr6qHVNa35Sh+dWo2i/12Fta3Q4FO+UswU58Qe6ol/WdX9mCKyqR4GkabaPkiNiVtytiui09xvofeZIZCQ32NdZCJp6bfu8HJQuUpfVf8HYWFOWaln7xl/aUE22WueS7VPrFY8mh8aRgOlRu0UdzKrsqt+WSDN1ZrEG5KI/ArQV1f7yW+cCMlMdxT1tEn+4QanCgZoztp8pcYHNWZLYVsV/77+nrnq8RxA5iNPgtnbFJ+8YPV2fXuyk5kmUQJ13rOD+5KxRQBJn9LQ/1S59y0flUqn2l2y1ivPEq81cZg/KhdkVZfNJ5TdGCzHjUDYRoqzsm/tUvYPpbyth9kACVlf8voZUvmu0EMuXZtMadkXfR6OHXXr7a+2FcqNUw45xgbHt3hFpXcw4GA7ZV7Rnp7R4ZiXq7fc6sb5VWBLP6MRhqdUUz8pU7D9eoVhKJ0kGb65UipfbVPzY7+EWv1wVt/rdQ71oIDkQsU5EcMXyWKRb5oHPXkBF5fCz3RTQNSe6Q5aPIr14yDzSnF6txApzGWlrkxgyVptfqX95FsJFFHs1t9XrFQiBCBpE1MtCn1Aq/TpX8r7wwxNu2x6ZtNx4S/OOglwo0CnIt6wclN2BG8ajBf/0ajyZ6w0gwximHkgkOpRTQ6XuCnF0xzRrYGGekAlNPmDr8IR4zCZmXbInRGNWazQ6xJ4agdYG2dt7dGYeDiSsHIE3FRWPwIuagISVQ3/DUPeSYQduGHbugI1/iLv+V5PYHnKIxaU91aqcB8PlQqZb9/l1c938HQ6pvqEmN9kLXNHAmjXhRH51zr2pqCq8YVpGlfj1z1BRO3xzvj5Waqy+Oa14U0O+Y7a5Zs6fkZ8OB1cGUddAJ+pRvFDKFuXT2Fim+mEF+Zc+fSJcdhksbFpdXLm7rrx+YXVuE3mcBu9WQgI671iPWe44IQGVi/XSMX6ljayUCJS2KvDX97IQVMj73TDV+qcpImw3ynZ6GQqTlE/kYicAtBVTz19euNCU4cbrlWg66lNI/pni9Ruv2nW/KsRDXLm2NdPhudARPg4SkM4QUZMG74HvQgNvfzicZz2WqgWCuROu4PIAHlw+4UmSx2nQg1nRqMs36NiR/oSFCAUBEQMTCqHu1xIOXAL+XhAQtdyO3ziHL8fO3TBk2uh8jUyrUFxNQ7em6myPn231OT5dc2XnoK+dx97pXf9JpWD5+zkW9RepWgZPqIET3Xx2mUsrKACXk34Dp/6uIYe/A4ebLLrS6d97AuctUl07V5Ra/K3ReFaCVmRMzWC8ONvLtTYZ0OS+w3mpqBHcj4bncqsEJShXNzpzAJN/zjupjjLjeZ6B/O2sJzxGK8aRvMfCNFV2RWml+al+uUj9B7fg5g94iKv4B8wVAgz6QMMiWRomyUj5cazVQh1ZpgNpDQP2L5pwrgYSkP9naV/S/j7MG7iv0/uwCbMhizfMa1tqAejS2EJD7GWlavQLMPe2KO9+h/xoE9wP6Tw6o0q4BHKFYS63vjyFc9mS5WvsVjnZG1894TKHYRzJpap0ifI7cYYcYaYZKUSv+F7QLeIXu1zFNOZyASu+ifuNv4wqyns6AfsEL8h7C8+8lwtW/+plDh0nm/1a22Zcmtuz1DQiZ7JDC+ajjd1WXU8jETRFknXXwcpzveaagQOgXRN2+0MjQh2+ef+Yn1GNIg1/zCsG0DcQ5TJwMSqTEz+YdygYDL0SpLHkbp9JiTg3GmI2+u1SI2DcfWTJoFmBZwo4JBggRKVSMPvcnZj5OGvQw3U3vPzFXNe+2i1qodyeBcTUe4iGPgmAZngg/pFK/oIPDMwhNjaC59yZaqJMBmaHADnjyBtEk7ZPmq8fTpj4CpNiYJk7OhKziZdtsESH4lZLOFpJvXCNtQtIqAZhBQy47EGOybhso8Wy+40pIhQVFlrG2PlVNAdmAKYAz+4iQ7Xkf11CJijMjNCOnWhP4yOqsYcInndOuhz/o8Upoq2x36P+mnWtAvQ/ojK6HFrGoOMz+qnh1hfQAGYkxTHqzg8nFghMylVt/k/UQvn5YoFcvKvPaDW3RW+k9/dM1ajHrgPRexgLDL7VvTotaiWfGeeh8W78kWgW9aAFoWAsOQfk3BVPY9dA0TT4Tl7CBi8vIvHXxc8vIrHPmeMWVNGuGrthPsAdMCMOCgPf7+ALz5wHIOu68hKpeFOpvEsRvo71FKl4QulHLEDmHzS62NRPkzEA+TWqKnkVGn6DUyFIuQM3IsbfxJ+lqKjA7XuiXnHyqsCqdSHJrzCpFCBvwQ1Iykj/avIucfDwTcfQTeRCvV8hw2GQi+aFZo1Gcxbo/co7RMgRoWz1s3ol6DtFuUWXFCot7dVOwO0WJ54RtVAeJeSSbbsU8sqTwhby+j0qSeW4+8B9z7Vkrjox0mfUHZcqCGd9rhs/qqAaWDD3s8m7QTp+k/+5yS/QVWxr1vfCrw1XmVGPTuXJ5/Y/kDlf/RWUuA3/zfRDXFzHH73FPSRjH6XRipeafgiJG3+pNIIdXxKPRMqEcleCImBOQxpRN6uyTSB92H5WouRyHL8OdTYtrNg1hzHpnmIt9+tklv8hiyCcX6wj1K3JfFfx8KilXYpVLR4/MSL+6UmmVwWot3hjoPrLz/zp04NzQWGvFJDvbu0OVIa1jMC1pAHVoApoBRP2tg4BS5Eu24CKFCR3j5kqATefky7j4I/6qq88Dc0AwZnlvPC3i/dedkl/yq3rpCe1/VxjgXrPlb/vZkB+OQs9zTnnyy9DuRD6rFIMhI/8iWDZUn+9kAMbOKpzeiUFZv+74EUFqaHt7wCTxLvt8gRdnzZPfnxgD2C/6mszkbDAfcYf1HEr/tEWDbTtDevDuGPRiE2PUkFpzdv3IQV5eKLyMLMHi31CLEUnyd3kxygRo45NM9wJXiALlnBEoj5gm9jXZ9DqGv5cevccZRrsZJXjyc/BkfAhyLym/oVS8ubEK2NYtsC8fn+duH/N79KbcTUr3k9zdzKNveKp3rKYz+m0oOQcPwpVKAeV9k+cl9wNhA6By5DQmUh8ChlG7b1xiUZjGpAzRLHPilrJX9XJaXeflMsqTglbyDsuZMlZGBNouxaGG0L8LpMU5RXb0BjWOSF/gE7WKOBmST3kwPDKinooAqb4PkwQd0C4WrdeRr1zWa08h0u1ESvV3ukpQLPXV07de9Vl/LGuroOe1gNChjg7tppHNTLqNkb+ikdYMF0lrRx4D8w+NBUSkJUmXkEOLYUEnICiHIKJnEF4kXwGZxRvHDGKw+TNKUT6IEvNxaliFJQkEVAl2LS56wux2nwBqk8gG4D+ZmQxoj4Bvw6jKIBiMzIFkifQz4rVFN7roilQdQL7PX/Awy3IVHF+U6YJ7EXyLkglNGDc1qsf6YX/l1Lm1QCbmcP+l6gCr0Ljb3AD0GEii9/u67MwNRUAPWxA4lYVlfrnUUF8JCX+Nke8WJSyyr+qZBUiXvQuziuDKcP9Kymx0RgyBVUdT9PrDozY5WtHdMdlCtIxfzz6vAjFmZi/+H2AsRAQQF8vmjm/vQiKbcYzAuH9wH8NpyZ+laeh9EK7qWgTaAbqSAhkHoULjzaOHUB75J7Gsquq/aqQsyWrHVog/S8RXVFIxBIpQWRxAJ5A9NAmQg77mQbcgog1iNQDg5d9LERGPS8QSccKtga1AGq/BpQkHFFmfsgbmVSIdCzCTRD4F23PP8DHzwtEITPuKJrrKcMAspG/pnrfSszOQnPWkj1qzwNxaH/hk6cLE14113BUMz1jq6DPaDM8Ma6fhzbIVEfSSJMWwDx0PCc6llNtYlaHsq1jZGzcjLhR+FPcfp6AgC/aXtwDfPxi2KStBpGe2zj8AO0hZRqL/1kbyOHTlrSGmkQGHGGCz0fh2JOOZ03Hsq5NkHQoszqGc+2mY+qVFk0If509qOTnKMMC36bRtLGOpb42kU5npL/BuH4etZ+De92DDbDOl7RAIExFGeBBYVJqNs8z6RZMtTHScUkyBJSy0YfcmEBX2AZ36AwsE7sKCAYLvEdt4C9xFiCTMWVs3RvfYX28icc2k1WgeqHj2dWx7GkT4zqUFR0jjXbT34Yw7zojd7nPgQpjLj4LczkRVGIuJ4J6rM9Zn1OUlXIWZaUwUwaZoqyUzpTBlDUpPGNzFAB2UwM9UwNrNE7DSEITQURMgafLkfVN6K7DNQM4FKaICpM3VHa/zPPUppoWy4EuZawu4heZkVqgy9gzpeQsox6I7WLmEDCfdm8p6iJCFiIoBSmpwrF/oEbF196idK4tGgr1qnSBAO2q+DJE/RVgM/o4oEk59QpdypkuYq4ukYfba8U0uEG27KHCtqTN2KYBMKV8yqjj8ymgN8+xYZ6DZJ6jgp8NQ5rfBqcUwdIJ6VzGMZ0Z1UxOS2ge54psujcno1mWobmzFJiGQRBNBPiYk0vjY2puF3qxHARMRc7vpQh0D8aKmMdILodpRQCiC7fdgOUYrWiJrq8ymlhhRjzh+73xZROP6CJ5rJV0Kfu6iPG6RNrJnKUj4oavzzFlaQy6zKWm1NSAwkZgyDQC97BNE3/UJnZ3v09q7d0ZFBddscyvBFouCJi+YsZSjetWIsSetuc89hHUcWFan1rqI/fiLtoLToRssa7xNByFIi8aB2F72p7nzs/IfouiNpPfX6P9PuNviGa9kLEwmz256haOJ4R9oDQdCV1TYuO8xbp34N7IeY5K+3kB+N4/OvfHdsdJ9HYnSM/Culs4/y/sgyL4i9TctmnJFtjWwn4/Ahb13orBz2saNe+6vwNjJu6+1rn4B2jFJqd/fwvzVmv/Lz9mkveOXzLwOq06cdhH5olutpycqTmqmW5jCLj8l5VeoFnUBN7U5AMrxPLUQb5YM5DchSM/Z7zPFoO3KrnlEPZbhek8Wupu7XOS17XPbwn3Yetaz/Ah8EH4yHH5bQ2rECWs1wvHPuHZJuzzreEAEyyrAo8KCdc9h4E1nGXqcbbG6ZdN7mVhv680Xe7h6x7FbTguUpMznXUeXSLkauva0ecrajudLJoGcSga2c+/e5OeZYxwlI0cNxcrM2FDC+pqqKnChxvfWx+zvpGqsD4BNh7bGSeMCNN4fX0qeVIlPfEDsyGJ7/qFHedrjDcIXmzbCDEhlJFjUoGLm7u8K0OLzK9gaKTZc5fU3q69JvHtR89GTeRGPjnOgjohlBtSVX2kX9JFG8EJ7Varm8DZUcgoZpOrWNBPCGpgpDzSqEmI8yqr34H1keYsSupcAPDcjwQasD9yPkjC/pAwDaSW+sh9fhedxw8Rcr117QEVTk+l/eoQwO7NXQY6UEwIwBorTRsXyeNHbxoAjVHunZnEXAeYKpAA7/0lhJ8uk4rYdDSkZh8FGK1y70LQGIqJ1NOMkGnsYGi8Tcny0FB+mNoZHIDjvsgbyyje0uvvidmKx+uuDLrjB2fW9IOq+nrInkqvvfdrNmznInyblLH/Jp0ERdDZBK9lEtJZn9x5iLTHhftaEXKfzTnNDwNQ7Flnkdx6aAKmmaSUh1QmwG8tGX4ogcO1dO6KIMd72l72vZ/5LJF5X2m6PPROKxtF2i2l+0x4PeX55+NnD4jGL00Thw38D7jOmGawqq+cHHOzsFl7cQ65RfYokTlaBP8lUk+JtFa4f9ek/AuoCr5lg1ib2X/sq6Ws5Xj7Oh2SbPoaJr3jrsPe/Yv2G8gEmG72rKB7R3xemS6wQiwzK0hMZ9ZTF4X8apN3PUu+0Nl8X8skunMqebS4J40w9E0GOaemGbnv1NucyxY1C2V3hbvMujIcqF40KLLrAomsc43nZprM80hluBc011n3EP990xk2nrWBBHS06fxUpLMp1JkUaRMxOo2Mwxk0gQ5paLn1Ugw0ISQObU8XfpIG4YijMyGOo2yCXIM13c5xDXz68aLIunFIJTfU+DAG7U7Y/2oLzy5vyHJE71w4Yb+dz++NDgLFWdis7Y8GMBQf1Bsldpz3XzQ87G3Ipf0BBs4zpgv0mryq/diZhj64bMaPJzOUwClr4xzspxV0oKki+DPOlj84NGgw6VlXk2yq+K0MPJ1bTlbTZkty7zFfZcuvo18nEBnMaUVuNRVnUFM1CkjLAzCq6nNuVDGQEW0FZIDVO8K88nXSoQhdxXddTsBQQpXBrGkZ0gDqFsuvZEMR0UVDcu5GFZpt9T3sUGPDn7qKQl1OylBCn68cbUGbGUUgx0/mcTcou/FcyW9YNnC+lEOc/zhXamHPHg13mXVzOPLcsrSqdKqOnTqbDJ1JpjaB1WkkthlUg1vuTY9YCyGqy9Zn+VYylha90+OXyv5COpUyT1QDSkxHf868NS99qXtykzsOkXmnMF0k0q4fuY93afOoOUURcrnN2XzyyfvEi4B4mKwAhwiHCHdGOA5wCMhzztebYdnvIH7RzECOUG6yKHEhyvocuonzB/svt/Dd1nhu4pk23BM644so+DKzYeFr3X1vfC9l+M2F88xWYubzzsV8+jL1EFmSx+H1laBznm8WJvfy/A1x/b6XxS7vF/kTixtEdoiK7g3p8H8974dKRsRTi6GSLZCkwuGdTv/oeV1DF505rbXb1pxjXvFBI08fO877bj9Jd/IJ+cd8JjdyNwz5tlAtd/69kFnl4uStr9MZCdcPecmTN9puRvGWhbPSmLKjqjtuW34VnyhQxSehDxQQ4BBzsKlg24UzL3mpfNkkuub+CZPDOlnv7XYlRv+u+Rujvgoxgg5hOhRC7Wz1zZ6GIuapRWmGqMqJvsOqupJFWPTUI/zUeXPnp96Fp+MKTU0nAuJhqgLiynUN5XwiUEutgOQtq8GaaVYClbvsvrrl86bFDP/925pmWPMSa5lqrZOsDWtfZR1YZ79V9FnlWUtutqqDvfqw1GpLj7WaeVb7P+3a6sYBW9iIfEd4ykuCC43cduzyMbrKRP4b/0FwjIFFnGYvR/S5LIF7hbLocbOkxVXi23mhssxMyZtyzg4vqNvuKnsx2CbnO2iK2G7NB80uqkatM2AJPXBKWxb4IYGLaHvegtUPlYe+pIVhCw1RM+c0R7Q6rjOjLKApIJKEv/MSZfVYAPOnORbXYGJC20O57ENAlHx2Ag9XX5r0TPIgOw4Hw+4aMYR7erz3TYvK0Rc6b7F8G63gjY/+/zSjG393r8m9oZeAIx294nlJ8xbe7/XUJdG8NJOV64pc52rbC2Ic7CvhNbvwhod9K/xPIb9n3qyoek4Sr/kFNfXUaaMrhc7jgX+LAHUp6PxH+cSR98rFbxVeOxfF+v0etf6X88TBlW2D/j/p7vvHyv3fD5Pwi+Dz4c47DoD3gNOgn+yT5srJj6it97aCvef/g2GPKS//72xOv7Lzjt+twnvv8P+E3i+7NSx9Lrr1r9ExgE/omgAwmfWnfqDtzV3T7+bdP4CPngMs+fhr/PJg0/0byBf/iqkv+GCM2Gof6lfN5XJ80nyFWQXMWOlLSWLbIrQyEey3Naw28C83DChDGiqQiuhojc1rRsBY7wNFfKT8ZuDRzaKRRwK+PF1rD2woLo+pC4ERihEnliEuht3GfIcZpzKW/j1SjE5A5igz9GB5sb33V6BqWoIjCDyLrUPR4Aa1spvBgazTvZbggz9mq3Vb0n5tymnBi+RsaX7gcMN7YyfSRQ1lN2PVeJn4NfjuJmmes1nDenxq2DqRpJQaPvhjNnRbTL+aMa0HDb+Tg/xNMZEfBMiYESE520+kKhrFhfJyJ+R/cThqYo2ASHolcgvEOiIvWaaWzDl6bDViJMaCdswIa530WIge1ZqP3HeEzdNk1dlWjjKNvRiq74E8af5SAz74Y7ZatyXtVwRFvuLbU+0iPOCB8drDki5KbdSkdmdwTNVylOKqSD37FTkKLfxKVWMjLeMjJD2EHum+2MswSp4p/XrCwGfSqiLOBN3t1RCc5B0vx3cY6GMXzeqAbldiyxxx1IKQ7t3jXXGEblfi3UE3KsK5NcZsbWmN5ic1PKpulzgK+YzS6zV6a22ldQeW60MD5xlL3lGMOusZzhIGe7aClcxuFd5FdzE50GiHWLfsIEJxD9I8qX3Suw5HcJS5tMKMwZFssbtcy42Gg4V7XP7GATTIEe2aiWremIbBlyuVEL77hWYcZahQlkKmxOHc3hQyAh9sRDE0gQztiEPtO1EZOfhna4YmkH/nAAD+7ryBA8BfZHHgfxuHoLGHjJnZvoHRXX85/N7ZIdPVphyFvD9w511t/T+nBNRwMufbbo0MDP7Dm3uH8QH2ozkY3Jq/jVPKb34vCWNscOPPRUkz+I+0CGvh0F7tRECDDO0641VUKpR6+BvNsRn8xx1u57wHyZuDeaMrebI0XE7e/czyrMwbe3xbw9as7q+dbBxokKFdZ9xE7Rn8l2BIvuBXSt3O/XO1I1/yu2fWZRks7YqTAB8K0dc6QNz9+c+H1OO5V+TWD41RzwxFIxHxW9bCgGIMajdHVFv6YJ/hADg2t4xxoHvGs4klWsbRcJ7bSH9vrUj8wb9YPDSDvN8B2V1hAA3yc9o13iW9TLDAF4IOslcMLUGGdsSBvxOVqe+9tUMTyFYztNcGAWiQI9q8FHVVtcHAF6WUcSBx6AvkwsFTVdKDUCUMli5LBGe54CzewfATPwvEcpRYkuBaxc/DLr8l/kZET/YI94JfQ3MynzoyGRnanxXvvIH3aC7PhVWuqI/eTLqqyxbusY2tjReia5hADdZo3tAJ1N1viaGw5o1V0ywYFPg3heeNcjKObAXw/XkhGth6mBhe27R+Gx+1OlLvE2NPNCuMeQONbkAtG+WSbGPcNwy5iZH58RoZBpf6kXiS1kRNpqaMMiXsg3NivfTG1kRx54I4gbg3OCVm37Je7aRoujJLPpdjsbFaxmwSdveXycYL6QrbYF1kycoTQ8adEFULCRC+w6L4NsOBDfGiAjvbaXVHeW0h3xOxwpo3Vk3DY1YN1gL/oygh90y34xr2Ke5eTwKia5gAI1ZZmzemktB8pd8t3z+3djODAvwzUQ2zteVelDUvYJt4y78gh5GsX82qt2LdPztr2ntbWq03HGUJi1YRFgE/1cnSVrDVPHs7bEWOFEdcUjxEiiRaKymzFyns38A72P/RBYysiuECvGToFUYJ353+YggD8JIh+v0Fz8hRoRw4SVZyS/K5fPbHLlqhKjpEYHI5g5bvLAaiVcMo4ZFaPgyWOYrA5XJI3mcQl3DKxGTe/6ualpdd2pP3aIoE9j5RvFF393c1XkB0DROoIRbWaP4nnHrkUW/PZKm0Wddu3YnTofekZeML0TVMoKaszfuQNolmymJdbAnRwNbDxPDawjq791Y0ycezNV7cXzRsrejsVLE1A8/u97k8O97wnjA1rBHL5oOQTCTMeyyjL8rv3lQyIdNaeFL+2jtpac3AgrI6O3WymxxtGbRSBj2S61Fv9WUG9XRXRzuMsGis5CyQNrQ6Lt4FaYeEIRrWSrXqMDDgJQOHAXjJgMdAkXRg66q0e+w87MgahydhYfHYRbM7AN5ZiTLoPzhyK3c+6klLOtoN9gqDGIy1X3UGgy0r1STo2XD36pgnagA/MA/MMqTaiMRq+NRcMVEKhxP1xracwEj52CJYv3YSPFAkP3GI9qgq0tCz92rhKgB+pCRN/9ctKZHr6tmfRWpfldjyRY/0xfIhF0ZoDXVOF0XIjwzu3dw7zwvEl7hoasjM4NZ8j/OjY8lLmWnWEdwELp9+ptbK030QTucASMO73ERO7rNv9z2wPm8LXANSxemVhLMyELgThFikGMhIu60R6jjspVhWXgURuxEObBhCy0dmaSTjPERTwd7Kjy8oHaZpDWfXAh0DP1RwPpu3MkH0WbdXCjNn72y/h6VDtxdpeN6HMI4MLIx/itqtDG6cUvkjxNEDOhG/ZBW6fmXheZPncvE7tM7ee/PqXvxcjKPJuxXuk74VBMlxQrhqun4DJrBIeCHPzPG8F79rUATxLCnY108l82H/HTd6Hh7/NgQp+wjeP4awIYH+2d8DADz1EQBgp+k/DXJPMjT/FvTY8w10PX6NBxY0PGuXCp+n1O5prVbSlb6Gs1C/Gd6abprJ1n5SPfrB+5YFegCg961f4cSjW+DsX+h/ijcAmPxVgNH3DH1dR734FQB23R+TaeLo3vG+EeWHMxezeGNGHoya9KcQ8jWAS379j5g5yv33Bg36ozV8912ilPPxyzfA7xM3uNArOl8BaIEAQMD/mdb+rYD7P9gdgn0z7l3pj+r25j2Z3+jHqcvNHMml8A3b/oXe8eJI3vz0QL8+vsXP0AndRnp1TEtXABJOkTUsmlUnAPx6pg7WD4UE7uBzB+SmKHbwBd+Iw7FAWqwkwhNF0m+vJsnublQOZ9hhivmyzaWY++40P9GDYyDVezszG5YOwG1Vo1mdGXzxztIHOYF74Ay2gAcrCeMUygFQhVRiXv4xkvNn5dzC2eZIpgtTFhkAxOI0CZ70I+LQ4QrUvJsnns+3qzFZGh+plA8GYghQriSQ6kCtfapnWbegUYyqRXNKDSk1cpGDlxzoKvlnfCmlBANAuYcFtKDUiVIfDKMmqdWSSbKweJlzMK7UJbrUOZ8xvieQ7eFGqkXczVkc8xt95qBGA3C30Q9wIY8QLYTKRkG8+ZXhrglf9xbw3L9hakOAGJxMqBCP05KT/M0wgNnKF8DN/38MOYB/x+AB8aEDjBC8/+3wZ/T1k9DDSsgGvv9PW3e//dLdBRhsbyGyPUwRVjEgywq+bhVzq53mCGvw0ZtYwe2sFurua9xWDL1ZoK2ORaF0RsozLPaaSUCBAatjhmkGoIyFWC7LmJIJvNoACYFzygWjQmUgPJRs4Y59xUX485O9hROu9/zR1Cv8Q2XuZeVk04QzWiBuNfYKPUM/kkj3XfpNPF07COCClU8XoA1cARastfMFIciJ9uacK3DvUe95Xo+dIMcvredY7ya+azkI22HC8C3Tcy73TD9+ZC11YbQtDce9YUnpfqAdo252ll2ekKPQc+TiU8CC6NLYJMEy6FLPY9bz3IwfU0tz4suWCejavEUgd6MLHU45dw2O7aG/bzt4zxfYjyvIo5xFSoUpYWOULjOfY0h4HsuOLOLnuqU5sRYyvOqjB8fJo585PPB19wSuyXfHYVEo5l7N0fiNjxOUeTxNBB4TDaDsZzwpUDucENj7jL+x5BEFmw84dxkZbPbtHkRs8wMnhcAj63809FVWTDZ14DZhJHjyo0GhoZ0aRkci9uWEEYBnWhrvvYwfqE5kOkC2VZIOniPTAfElurh/bO6rR8Ds79DHP89C+QG+YFHSBVpEbiaDRy6hdNAKyAq4jBtKkeXCnJRb4ADogAEtABeSBiWNKXVFtcI0ksUHOjVJqJREybcrdzNT7Y5nLAW82DJgGRkWkOBJf4BQyGH1L670954b4IXy+mY3LdR8Ey+QvWbasRNFKzaArn89Dw/I3EH4VkZPVAlANqhlkA7ajX8tBA9dDzQDNeiqm5prAtaatCPlZgD6oyuTNtQckuR2NVn5snwT7djZbbaN/2vXi66ZNj3npkahA1dZaboyj3vJlhoS5FJGeTLpxGwl+E5CZ6528hJENch6NPI9Z4VSMeSABQ1mqZGiCsb+IjzL06aonCBtU8zGTRTxbJE9E70wpZ559onsgK8J+l3m6oz3ZIZMawwdcpxhC1ggDaIgGazgASMMhQpoAhe0Q7TTF6IeevUH+fFsw4axPmPSlgADJAqZo+ZVrSyAIwZUcYGwSx4X3CHgjtnAUiP252KeG+0JfLvlmrvD51yuIPcKHqvAHPt5blOsELvEExQkQqHWCGUKE+dZa+IZC4jpMcihEgDbZVNE/g/VNTog0xtjgiKeumMhTo5D4sozHEu3fp55FhnBD4AUoI9u4YtY9QcQYwH0yseGhN8fkMaIATccJUEgYeAXODAdJhq6XjEqsequV5WcIggjqrsWOdBz+OVF+uGchkBj/BhHJYugaC4UJ1aKWa8Gm8m3UcG9IbCdIpr25Rre4P5hqyuBgFyJEecJ8LzIHUZkuPWqAIrUWinS0/O9KiwaGpaG2+m5KpWnTP5K8fwNDBtk9CvN3gDyJmMlLISEL46mU+2WNNwQjMeGiJ4uXHtnR+x6dOBtcOLowH2/UlLM9WgNAJjYYTRM0WyBKTAPlsNWWACLfAsyFOBhGJEiUgbkzzwa4uLkUufy4btfs0wU0xh/ZOPDKBjvnJDTuzWOnVMy3TQBbIEsMXgwHAqpqwHQx0MZiXNiBPKYQFLujiksVOwYcN5WvdCcPoAJ62oTEeEANpCNwEjn8hlWodWjur+Xje0HVikzMhcQ0LuSXzhMBLuWpQ3MaawpKEjDBoAPA2stgk5mLYTPhVoUk6FULFyLo3JYy0ATG2GhUcCacSaglkuwRXOilqfOkTF8IobXBgFgaIVALQL4FVELAVEpwNMUEH52+leybs/jnar1H/LOjJPxRAaLG2g4Qq7ShywxINdmqcSOqAK+nYZTM0xqUvyG5UINOZpI9GhsT3KlErG6fOjhTa0WyxIKlDVIPUf0hzqpTuzBIyFfxWi4eBMVqeDE3Q1qOGssTkfjH7tMlMauaKdgJ4JM7MGp2NrYUySXbrE7Mn4ECJB6I/z1FmNMag5xxmRMXLz4BZ22orGg1iBxnSgrYdWnqS9pPKBC1VkXP1f55Bxf8bgk1EOfJ0O4U25RAs82LrrKKRHxSU2jloyy7HqdrdJxAOeUd25Wb70oiSnrKNcU/oGTmmgNh0a1RIzoga4Oz9mddAmRlxLVqnzLiFNptN+/UuWQk+6UymoinuQe33SDagoW/amGfD8OAAAA","SS":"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","SB":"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"};
  var OY = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  var W = 3508, H = 2480;                       // A4, 300 dpi
  var MM = 96 / 25.4, K = W / (297 * MM);
  var CSS = ".crt{position:absolute;left:0;top:0;width:297mm;height:210mm;font:16px/1.35 SS,sans-serif;color:#23213f;-webkit-text-size-adjust:none;text-size-adjust:none}" +
    ".crt,.crt *{box-sizing:border-box}.crt .a{position:absolute;white-space:nowrap;line-height:1}" +
    ".crt .st{width:38.8mm;height:38.8mm;border:.25mm dashed #8f8cab;border-radius:50%;display:grid;place-items:center;font-size:11pt;color:#55536f}" +
    ".crt .qr{width:24mm;height:24mm}.crt .qr b{position:absolute;left:-13mm;width:50mm;top:25.2mm;text-align:center;font:normal 7.5pt/1 SS;color:#55536f}.crt .qr b+b{top:28.4mm;font:normal 7.5pt/1 SB}" +
    ".crt .sf{font-family:SF;color:#383285}.crt .sb{font-family:SB}" +
    ".crt .bl{font-family:SB}.crt [data-f=ism]{border-bottom:0!important}" +
    ".crt .t{font-size:11pt}.crt .s{font-size:8.5pt;color:#55536f}";

  function yangi(s) { return s.replace(/O[ʻ‘'`’]/g, "Ö").replace(/o[ʻ‘'`’]/g, "ö").replace(/G[ʻ‘'`’]/g, "Ğ").replace(/g[ʻ‘'`’]/g, "ğ").replace(/S[hH]/g, "Ş").replace(/sh/g, "ş").replace(/C[hH]/g, "Ç").replace(/ch/g, "ç").replace(/['`‘’]/g, "ʼ"); }
  function joriy(s) { return s.replace(/([OoGg])[ʻ‘'`’]/g, "$1ʻ").replace(/['`‘’]/g, "ʼ"); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function kun(v) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ""); return m ? { y: m[1] + "-yil ", d: +m[3] + "-" + OY[m[2] - 1] } : null; }
  function qalin(s) { return s ? '<span class="bl">' + s + "</span>" : ""; }
  // "2026-yil 25-dekabr"
  function sana(v) { var a = kun(v); return a ? a.y + a.d : ""; }
  // "2026-yil 21-dekabrdan 25-dekabrgacha"
  function davr(x, y) {
    var a = kun(x), b = kun(y);
    return (a ? a.y + a.d + "dan" : "") + (b ? (a ? " " : "") + (a && a.y === b.y ? "" : b.y) + b.d + "gacha" : "");
  }
  function cfg() { return (window.SURVEY_CONFIG || {}).CERT || {}; }
  function fmtId(id) { return String(id).replace(/[^0-9A-Za-z]/g, "").toUpperCase().replace(/(.{4})(?=.)/g, "$1-"); }
  function pageUrl(page, id) {
    var base = cfg().SITE_URL || location.href;
    return new URL(page, base).href + "?id=" + encodeURIComponent(fmtId(id));
  }

  var fontsP = null;
  function loadFonts() {
    return fontsP || (fontsP = Promise.all(Object.keys(FONTS).map(function (n) {
      var f = new FontFace(n, "url(data:font/woff2;base64," + FONTS[n] + ")");
      return f.load().then(function (x) { document.fonts.add(x); });
    })));
  }
  function loadImg(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error("fon")); }; i.src = src; });
  }

  // cert: {id, name, seriya, raqam, sana, dan, gacha, direktor}
  function render(cert) {
    var d = String(cfg().DIZAYN || 2), yo = cfg().YOZUV === "yangi", k = function (s) { return esc((yo ? yangi : joriy)(String(s || ""))); };
    return Promise.all([loadFonts(), loadImg("sert_fon_" + d + ".png")]).then(function (r) {
      var holder = document.createElement("div");
      holder.style.cssText = "position:fixed;left:-20000px;top:0;width:297mm;height:210mm;overflow:hidden";
      holder.innerHTML = "<style>" + CSS + '</style><div class="crt">' + TPL[d] + "</div>";
      document.body.appendChild(holder);
      try {
        var root = holder.querySelector(".crt");
        var F = function (n, h) { Array.prototype.forEach.call(root.querySelectorAll("[data-f=" + n + "]"), function (e) { e.innerHTML = h; }); };
        Array.prototype.forEach.call(root.querySelectorAll("[data-t]"), function (e) { e.innerHTML = k(e.dataset.t).replace(/\|/g, "<br>"); });
        F("seriya", esc(cert.seriya)); F("raqam", esc(cert.raqam)); F("direktor", k(cert.direktor)); F("ism", k(cert.name));
        F("dan", qalin(davr(cert.dan, cert.gacha))); F("sana", qalin(sana(cert.sana)));
        // sana berilmagan bo'lsa, "O'qish davri" qatori chiqmaydi; direktor ismi bo'lsa, oldida imzo uchun joy qoladi
        if (!cert.dan && !cert.gacha) Array.prototype.forEach.call(root.querySelectorAll('[data-f=dan],[data-f=gacha],[data-t="Oʻqish davri:"]'), function (e) { var a = e.closest(".a"); if (a) a.remove(); });
        Array.prototype.forEach.call(root.querySelectorAll("[data-f=direktor]"), function (e) { var g = e.previousElementSibling; g.style.display = cert.direktor ? "inline-block" : "none"; });
        F("qr", "<b>" + k("Haqiqiyligini tekshirish") + "</b><b>ID: " + esc(fmtId(cert.id)) + "</b>");
        var n = root.querySelector("[data-f=ism]"), p = 27; n.style.fontSize = p + "pt";
        while (n.scrollWidth > n.clientWidth && p > 10) n.style.fontSize = --p + "pt";
        return paint(root, r[1], pageUrl("tekshiruv.html", cert.id));
      } finally { holder.remove(); }
    });
  }

  function paint(root, bg, url) {
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d"), o = root.getBoundingClientRect();
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(bg, 0, 0, W, H);
    // chiziqlar
    Array.prototype.forEach.call(root.querySelectorAll(".a, .bl"), function (e) {
      var s = getComputedStyle(e), b = e.getBoundingClientRect(), x = (b.left - o.left) * K, y = (b.top - o.top) * K, w = b.width * K, h = b.height * K;
      if (s.borderBottomStyle === "solid" && parseFloat(s.borderBottomWidth) > 0) {
        g.fillStyle = s.borderBottomColor; var t = .3 * MM * K; g.fillRect(x, y + h - t, w, t);
      } else if (s.borderBottomStyle === "dashed" && parseFloat(s.borderBottomWidth) > 0) {
        g.strokeStyle = s.borderBottomColor; g.lineWidth = .25 * MM * K; g.setLineDash([9, 9]);
        g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 2, 0, 7); g.stroke(); g.setLineDash([]);
      }
    });
    // matn: brauzer hisoblagan joylashuv bo'yicha
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, rg = document.createRange();
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    while ((n = tw.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      var s = getComputedStyle(n.parentNode), size = parseFloat(s.fontSize) * K;
      g.font = size + "px " + s.fontFamily; g.fillStyle = s.color;
      var spaced = parseFloat(s.letterSpacing) > 0, txt = n.nodeValue, parts = spaced ? txt.split("") : [txt], pos = 0;
      parts.forEach(function (ch) {
        rg.setStart(n, pos); rg.setEnd(n, pos += ch.length);
        var b = rg.getBoundingClientRect(), m = g.measureText(ch), a = m.fontBoundingBoxAscent, ds = m.fontBoundingBoxDescent;
        if (!b.width) return;
        var base = (b.top - o.top) * K + b.height * K * a / (a + ds);
        g.fillText(ch, (b.left - o.left) * K, base);
      });
    }
    // QR
    var q = QR(0, "M"); q.addData(url); q.make();
    var box = root.querySelector("[data-f=qr]").getBoundingClientRect(), N = q.getModuleCount(), cell = Math.floor(box.width * K / (N + 2)), side = cell * N;
    var qx = Math.round((box.left - o.left) * K + (box.width * K - side) / 2), qy = Math.round((box.top - o.top) * K + (box.height * K - side) / 2);
    g.fillStyle = "#fff"; g.fillRect(qx - 2 * cell, qy - 2 * cell, side + 4 * cell, side + 3 * cell);
    g.fillStyle = "#23213f";
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (q.isDark(y, x)) g.fillRect(qx + x * cell, qy + y * cell, cell, cell);
    return c;
  }

  function toBlob(c, type, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error("canvas")); }, type, q); }); }

  // Bir betli A4 PDF (ichida 300 dpi rasm)
  function pdf(jpg) {
    return new Response(jpg).arrayBuffer().then(function (buf) {
      var parts = [], len = 0, off = [], put = function (x) { parts.push(x); len += typeof x === "string" ? x.length : x.byteLength; };
      var obj = function (i, s) { off[i] = len; put(i + " 0 obj\n" + s + "\nendobj\n"); };
      var pg = "q 841.89 0 0 595.28 0 0 cm /I Do Q";
      put("%PDF-1.4\n");
      obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>");
      obj(3, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>");
      obj(4, "<</Length " + pg.length + ">>\nstream\n" + pg + "\nendstream");
      off[5] = len; put("5 0 obj\n<</Type/XObject/Subtype/Image/Width " + W + "/Height " + H + "/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length " + buf.byteLength + ">>\nstream\n");
      put(new Uint8Array(buf)); put("\nendstream\nendobj\n");
      var x = len, t = "xref\n0 6\n0000000000 65535 f \n";
      for (var i = 1; i < 6; i++) t += ("0000000000" + off[i]).slice(-10) + " 00000 n \n";
      put(t + "trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n" + x + "\n%%EOF");
      return new Blob(parts, { type: "application/pdf" });
    });
  }

  // Serverdan ID bo'yicha olish: {ok, found, status, cert}
  function get(id) {
    return fetch(window.SURVEY_CONFIG.SCRIPT_URL + "?action=cert&id=" + encodeURIComponent(id)).then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw new Error(r.error || "server"); return r; });
  }

  // img va <a> larni to'ldiradi
  function mount(cert, img, aPdf, aPng) {
    return render(cert).then(function (c) {
      return Promise.all([toBlob(c, "image/jpeg", .92), aPng ? toBlob(c, "image/png") : null]).then(function (b) {
        return pdf(b[0]).then(function (p) {
          var name = "Sertifikat_" + [cert.seriya, cert.raqam].filter(Boolean).join("_");
          img.src = URL.createObjectURL(b[0]);
          aPdf.href = URL.createObjectURL(p); aPdf.download = name + ".pdf";
          if (aPng) { aPng.href = URL.createObjectURL(b[1]); aPng.download = name + ".png"; }
        });
      });
    });
  }
  window.CERT = { get: get, mount: mount, fmtId: fmtId, pageUrl: pageUrl };
})();
