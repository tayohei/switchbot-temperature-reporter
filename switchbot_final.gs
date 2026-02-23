/**
 * SwitchBot温湿度計データロガー & Discordグラフ通知スクリプト (最終版)
 * 
 * 【セットアップ手順】
 * 1. プロジェクトの設定 > スクリプトプロパティ に以下を追加:
 *    - SWITCHBOT_TOKEN: SwitchBotのトークン
 *    - SWITCHBOT_SECRET: SwitchBotのシークレット
 *    - DISCORD_WEBHOOK_URL: DiscordのWebhook URL
 * 
 * 2. CONFIG.DEVICES にデバイスIDと名前を設定
 * 
 * 3. setupTriggers() を1回実行
 *    → データ記録(10分おき) + レポート送信(毎朝6時) が自動設定されます
 * 
 * 【便利な関数】
 * - testConnection(): 接続テスト（SwitchBot API + Discord）
 * - setupTriggers(): トリガー設定
 * - listTriggers(): トリガー確認
 * - deleteTriggers(): トリガー削除
 */

// ========================================
// 設定
// ========================================
const CONFIG = {
  // API認証情報（スクリプトプロパティから取得）
  SWITCHBOT_TOKEN: PropertiesService.getScriptProperties().getProperty('SWITCHBOT_TOKEN'),
  SWITCHBOT_SECRET: PropertiesService.getScriptProperties().getProperty('SWITCHBOT_SECRET'),
  DISCORD_WEBHOOK_URL: PropertiesService.getScriptProperties().getProperty('DISCORD_WEBHOOK_URL'),
  
  // 温湿度計の設定（デバイスIDと表示名）
  DEVICES: [
    { id: 'DEVICE_ID_1', name: 'リビング' },
    { id: 'DEVICE_ID_2', name: '寝室' },
    { id: 'DEVICE_ID_3', name: '子供部屋' },
    { id: 'DEVICE_ID_4', name: '書斎' }
  ],
  
  // スプレッドシート設定
  SHEET_NAME: 'SwitchBotData',
  
  // グラフ設定
  GRAPH: {
    WIDTH: 1000,
    HEIGHT: 500,
    TEMP_COLORS: ['#FF6B6B', '#FF8E72', '#FFB088', '#FF5252'],
    HUM_COLORS: ['#4FC3F7', '#29B6F6', '#039BE5', '#0277BD']
  },
  
  // データ検証設定
  VALIDATION: {
    TEMP_MIN: -40,
    TEMP_MAX: 60,
    HUM_MIN: 0,
    HUM_MAX: 100
  }
};

// ========================================
// メイン処理
// ========================================

/**
 * データ記録（10分おきに実行）
 */
function recordData() {
  try {
    const sheet = getSheet();
    const timestamp = new Date();
    const headers = getSwitchBotHeaders();
    
    const rowData = [timestamp];
    let successCount = 0;
    
    CONFIG.DEVICES.forEach(device => {
      try {
        const data = fetchDeviceStatus(device.id, headers);
        
        if (data && isValidData(data.temperature, data.humidity)) {
          rowData.push(data.temperature, data.humidity);
          console.log(`✓ ${device.name}: ${data.temperature}℃, ${data.humidity}%`);
          successCount++;
        } else {
          console.warn(`⚠️ ${device.name}: 無効なデータ`);
          rowData.push(null, null);
        }
      } catch (e) {
        console.error(`❌ ${device.name}: ${e.message}`);
        rowData.push(null, null);
      }
    });
    
    sheet.appendRow(rowData);
    console.log(`📝 データ記録完了 (成功: ${successCount}/${CONFIG.DEVICES.length})`);
    
  } catch (e) {
    console.error(`データ記録エラー: ${e.toString()}`);
    notifyError('データ記録に失敗しました', e.toString());
  }
}

/**
 * 日次レポート送信（毎朝6時に実行）
 */
function sendDailyReport() {
  try {
    console.log('=== 日次レポート作成開始 ===');
    
    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();
    
    if (data.length < 2) {
      console.log('データが不足しています');
      return;
    }
    
    // 集計期間: 前日6:00 〜 当日6:00
    const now = new Date();
    const endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 0, 0);
    const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);
    
    // データフィルタリング
    const filteredRows = data.filter((row, i) => {
      if (i === 0) return false; // ヘッダー除外
      const rowDate = new Date(row[0]);
      return rowDate >= startTime && rowDate <= endTime;
    });
    
    if (filteredRows.length === 0) {
      console.log('対象期間のデータがありません');
      notifyError('日次レポート作成失敗', '対象期間のデータが見つかりません');
      return;
    }
    
    console.log(`対象データ: ${filteredRows.length}件`);
    
    // グラフ作成
    const tempChart = createTemperatureChart(filteredRows);
    const humChart = createHumidityChart(filteredRows);
    
    // Discord送信
    sendToDiscord(tempChart, humChart, endTime);
    
    console.log('=== 日次レポート作成完了 ===');
    
  } catch (e) {
    console.error(`日次レポートエラー: ${e.toString()}`);
    notifyError('日次レポート作成に失敗しました', e.toString());
  }
}

// ========================================
// SwitchBot API
// ========================================

/**
 * デバイスステータス取得
 */
function fetchDeviceStatus(deviceId, headers) {
  const url = `https://api.switch-bot.com/v1.1/devices/${deviceId}/status`;
  const options = {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true
  };
  
  const response = UrlFetchApp.fetch(url, options);
  const statusCode = response.getResponseCode();
  
  if (statusCode !== 200) {
    throw new Error(`HTTP ${statusCode}`);
  }
  
  const json = JSON.parse(response.getContentText());
  
  if (json.statusCode !== 100) {
    throw new Error(json.message || 'API Error');
  }
  
  return json.body;
}

/**
 * SwitchBot API認証ヘッダー生成
 */
function getSwitchBotHeaders() {
  const token = CONFIG.SWITCHBOT_TOKEN;
  const secret = CONFIG.SWITCHBOT_SECRET;
  const t = Date.now();
  const nonce = Utilities.getUuid();
  
  const data = token + t + nonce;
  const signatureBytes = Utilities.computeHmacSha256Signature(
    Utilities.newBlob(data).getBytes(),
    secret
  );
  const sign = Utilities.base64Encode(signatureBytes);
  
  return {
    'Authorization': token,
    'sign': sign,
    'nonce': nonce,
    't': t.toString(),
    'Content-Type': 'application/json; charset=utf-8'
  };
}

/**
 * データ検証
 */
function isValidData(temp, hum) {
  return temp !== null && temp !== undefined &&
         hum !== null && hum !== undefined &&
         typeof temp === 'number' && typeof hum === 'number' &&
         temp >= CONFIG.VALIDATION.TEMP_MIN && temp <= CONFIG.VALIDATION.TEMP_MAX &&
         hum >= CONFIG.VALIDATION.HUM_MIN && hum <= CONFIG.VALIDATION.HUM_MAX;
}

// ========================================
// グラフ生成
// ========================================

/**
 * 温度グラフ作成
 */
function createTemperatureChart(filteredRows) {
  const builder = Charts.newDataTable();
  builder.addColumn(Charts.ColumnType.DATE, '時間');
  CONFIG.DEVICES.forEach(d => builder.addColumn(Charts.ColumnType.NUMBER, d.name));
  
  // データ追加（nullチェック付き）
  filteredRows.forEach(row => {
    const validRow = [new Date(row[0])];
    let hasData = false;
    
    // row[1]=T1, row[3]=T2, row[5]=T3, row[7]=T4
    [1, 3, 5, 7].forEach(idx => {
      const val = row[idx];
      if (val !== null && val !== undefined && val !== '') {
        validRow.push(val);
        hasData = true;
      } else {
        validRow.push(null);
      }
    });
    
    if (hasData) builder.addRow(validRow);
  });
  
  return Charts.newLineChart()
    .setDataTable(builder.build())
    .setTitle('🌡️ 部屋別 温度推移（前日6:00 - 当日6:00）')
    .setXAxisTitle('時間')
    .setYAxisTitle('温度 (℃)')
    .setDimensions(CONFIG.GRAPH.WIDTH, CONFIG.GRAPH.HEIGHT)
    .setCurveStyle(Charts.CurveStyle.SMOOTH)
    .setPointStyle(Charts.PointStyle.NONE)
    .setLegendPosition(Charts.Position.BOTTOM)
    .setColors(CONFIG.GRAPH.TEMP_COLORS)
    .build();
}

/**
 * 湿度グラフ作成
 */
function createHumidityChart(filteredRows) {
  const builder = Charts.newDataTable();
  builder.addColumn(Charts.ColumnType.DATE, '時間');
  CONFIG.DEVICES.forEach(d => builder.addColumn(Charts.ColumnType.NUMBER, d.name));
  
  // データ追加（nullチェック付き）
  filteredRows.forEach(row => {
    const validRow = [new Date(row[0])];
    let hasData = false;
    
    // row[2]=H1, row[4]=H2, row[6]=H3, row[8]=H4
    [2, 4, 6, 8].forEach(idx => {
      const val = row[idx];
      if (val !== null && val !== undefined && val !== '') {
        validRow.push(val);
        hasData = true;
      } else {
        validRow.push(null);
      }
    });
    
    if (hasData) builder.addRow(validRow);
  });
  
  return Charts.newLineChart()
    .setDataTable(builder.build())
    .setTitle('💧 部屋別 湿度推移（前日6:00 - 当日6:00）')
    .setXAxisTitle('時間')
    .setYAxisTitle('湿度 (%)')
    .setDimensions(CONFIG.GRAPH.WIDTH, CONFIG.GRAPH.HEIGHT)
    .setCurveStyle(Charts.CurveStyle.SMOOTH)
    .setPointStyle(Charts.PointStyle.NONE)
    .setLegendPosition(Charts.Position.BOTTOM)
    .setColors(CONFIG.GRAPH.HUM_COLORS)
    .build();
}

// ========================================
// Discord送信
// ========================================

/**
 * グラフをDiscordに送信
 */
function sendToDiscord(tempChart, humChart, reportDate) {
  const boundary = '----Boundary' + Utilities.getUuid().replace(/-/g, '');
  const dateStr = Utilities.formatDate(reportDate, Session.getScriptTimeZone(), 'yyyy年MM月dd日');
  
  const tempBlob = tempChart.getAs('image/png').setName('temperature.png');
  const humBlob = humChart.getAs('image/png').setName('humidity.png');
  
  // multipart/form-data構築
  const parts = [];
  
  // JSONパート
  parts.push(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="payload_json"\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    JSON.stringify({
      content: `📊 **${dateStr} の温湿度レポート**\n各部屋の24時間推移をお知らせします。`
    }) +
    `\r\n`
  );
  
  // 温度グラフ
  parts.push(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="files[0]"; filename="temperature.png"\r\n` +
    `Content-Type: image/png\r\n\r\n`
  );
  parts.push({ isBlob: true, blob: tempBlob });
  parts.push(`\r\n`);
  
  // 湿度グラフ
  parts.push(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="files[1]"; filename="humidity.png"\r\n` +
    `Content-Type: image/png\r\n\r\n`
  );
  parts.push({ isBlob: true, blob: humBlob });
  parts.push(`\r\n`);
  
  // 終了
  parts.push(`--${boundary}--\r\n`);
  
  // バイト配列結合
  const payload = [];
  parts.forEach(part => {
    if (typeof part === 'string') {
      payload.push(...Utilities.newBlob(part).getBytes());
    } else if (part.isBlob) {
      payload.push(...part.blob.getBytes());
    }
  });
  
  const options = {
    method: 'post',
    contentType: `multipart/form-data; boundary=${boundary}`,
    payload: Utilities.newBlob(payload).getBytes(),
    muteHttpExceptions: true
  };
  
  const response = UrlFetchApp.fetch(CONFIG.DISCORD_WEBHOOK_URL, options);
  const statusCode = response.getResponseCode();
  
  if (statusCode === 200 || statusCode === 204) {
    console.log('🚀 Discord送信成功');
  } else {
    console.error(`Discord送信失敗: HTTP ${statusCode}`);
    throw new Error(`Discord送信失敗: ${statusCode}`);
  }
}

/**
 * エラー通知をDiscordに送信
 */
function notifyError(title, message) {
  if (!CONFIG.DISCORD_WEBHOOK_URL) return;
  
  const payload = {
    content: `⚠️ **${title}**\n\`\`\`${message}\`\`\``
  };
  
  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };
  
  try {
    UrlFetchApp.fetch(CONFIG.DISCORD_WEBHOOK_URL, options);
  } catch (e) {
    console.error(`エラー通知失敗: ${e.toString()}`);
  }
}

// ========================================
// ユーティリティ
// ========================================

/**
 * シート取得または作成
 */
function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
    
    // ヘッダー作成
    const headers = ['Timestamp'];
    CONFIG.DEVICES.forEach(d => {
      headers.push(`${d.name}(℃)`, `${d.name}(%)`);
    });
    sheet.appendRow(headers);
    
    // ヘッダー行を固定・装飾
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#4285F4');
    headerRange.setFontColor('#FFFFFF');
    
    console.log(`シート「${CONFIG.SHEET_NAME}」を作成しました`);
  }
  
  return sheet;
}

/**
 * 日時フォーマット
 */
function formatDateTime(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy/MM/dd HH:mm:ss');
}

// ========================================
// トリガー管理
// ========================================

/**
 * トリガーを設定（これを1回実行すればOK）
 */
function setupTriggers() {
  // 既存トリガー削除
  deleteTriggers();
  
  // データ記録（10分おき）
  ScriptApp.newTrigger('recordData')
    .timeBased()
    .everyMinutes(10)
    .create();
  console.log('✓ データ記録トリガー設定完了（10分おき）');
  
  // 日次レポート（毎日6時）
  ScriptApp.newTrigger('sendDailyReport')
    .timeBased()
    .atHour(6)
    .everyDays(1)
    .create();
  console.log('✓ 日次レポートトリガー設定完了（毎日6時）');
  
  console.log('✅ すべてのトリガー設定が完了しました');
}

/**
 * トリガー削除
 */
function deleteTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => ScriptApp.deleteTrigger(t));
  console.log(`🗑️ ${triggers.length}個のトリガーを削除しました`);
}

/**
 * トリガー一覧表示
 */
function listTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  console.log(`=== トリガー一覧（${triggers.length}個） ===`);
  
  if (triggers.length === 0) {
    console.log('トリガーが設定されていません');
    return;
  }
  
  triggers.forEach((trigger, i) => {
    const func = trigger.getHandlerFunction();
    const eventType = trigger.getEventType();
    console.log(`${i + 1}. ${func} - ${eventType}`);
  });
}

// ========================================
// テスト・デバッグ
// ========================================

/**
 * 接続テスト（SwitchBot + Discord）
 */
function testConnection() {
  console.log('=== 接続テスト開始 ===');
  
  // 設定確認
  console.log('\n【設定確認】');
  console.log(`トークン: ${CONFIG.SWITCHBOT_TOKEN ? '設定済み' : '未設定 ❌'}`);
  console.log(`シークレット: ${CONFIG.SWITCHBOT_SECRET ? '設定済み' : '未設定 ❌'}`);
  console.log(`Webhook URL: ${CONFIG.DISCORD_WEBHOOK_URL ? '設定済み' : '未設定 ❌'}`);
  console.log(`デバイス数: ${CONFIG.DEVICES.length}`);
  
  if (!CONFIG.SWITCHBOT_TOKEN || !CONFIG.SWITCHBOT_SECRET || !CONFIG.DISCORD_WEBHOOK_URL) {
    console.error('\n❌ スクリプトプロパティが未設定です');
    return;
  }
  
  // SwitchBot API テスト
  console.log('\n【SwitchBot API テスト】');
  const headers = getSwitchBotHeaders();
  let apiSuccess = 0;
  
  CONFIG.DEVICES.forEach(device => {
    try {
      const data = fetchDeviceStatus(device.id, headers);
      console.log(`✓ ${device.name}: ${data.temperature}℃, ${data.humidity}%`);
      apiSuccess++;
    } catch (e) {
      console.error(`✗ ${device.name}: ${e.message}`);
    }
  });
  
  console.log(`結果: ${apiSuccess}/${CONFIG.DEVICES.length} 成功`);
  
  // Discord テスト
  console.log('\n【Discord Webhook テスト】');
  try {
    const payload = {
      content: '🧪 接続テスト成功！SwitchBot温湿度ロガーが正常に動作しています。'
    };
    
    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const response = UrlFetchApp.fetch(CONFIG.DISCORD_WEBHOOK_URL, options);
    const statusCode = response.getResponseCode();
    
    if (statusCode === 200 || statusCode === 204) {
      console.log('✓ Discord送信成功');
    } else {
      console.error(`✗ Discord送信失敗: HTTP ${statusCode}`);
    }
  } catch (e) {
    console.error(`✗ Discord送信エラー: ${e.toString()}`);
  }
  
  console.log('\n=== 接続テスト完了 ===');
}

/**
 * 手動でデータ記録テスト
 */
function testRecordData() {
  console.log('=== データ記録テスト ===');
  recordData();
  console.log('スプレッドシートを確認してください');
}

/**
 * 手動でレポート送信テスト
 */
function testSendReport() {
  console.log('=== レポート送信テスト ===');
  sendDailyReport();
  console.log('Discordチャンネルを確認してください');
}

/**
 * デバイスリスト取得（デバイスID確認用）
 */
function getDeviceList() {
  console.log('=== デバイスリスト取得 ===');
  
  const headers = getSwitchBotHeaders();
  const url = 'https://api.switch-bot.com/v1.1/devices';
  
  const options = {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true
  };
  
  try {
    const response = UrlFetchApp.fetch(url, options);
    const json = JSON.parse(response.getContentText());
    
    if (json.statusCode === 100) {
      console.log('\n【温湿度計デバイス】');
      json.body.deviceList.forEach(device => {
        if (device.deviceType === 'Meter' || device.deviceType === 'MeterPlus') {
          console.log(`名前: ${device.deviceName}`);
          console.log(`ID: ${device.deviceId}`);
          console.log(`タイプ: ${device.deviceType}`);
          console.log('---');
        }
      });
    } else {
      console.error(`API Error: ${json.message}`);
    }
  } catch (e) {
    console.error(`エラー: ${e.toString()}`);
  }
}

/**
 * 古いデータ削除（30日以上前）
 */
function deleteOldData(daysToKeep = 30) {
  const sheet = getSheet();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
  
  const data = sheet.getDataRange().getValues();
  let deleteCount = 0;
  
  // 後ろから削除（行番号のズレ防止）
  for (let i = data.length - 1; i > 0; i--) {
    const rowDate = new Date(data[i][0]);
    if (rowDate < cutoffDate) {
      sheet.deleteRow(i + 1);
      deleteCount++;
    }
  }
  
  console.log(`${deleteCount}行の古いデータを削除しました`);
}
