import AppKit
import CoreGraphics
import Foundation

// Draw the same low sun and sandstone silhouette as the in-game seal.
func draw(_ px: Int, path: URL) throws {
  let target = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4,
    hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  let context = NSGraphicsContext(bitmapImageRep: target)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = context
  let canvas = context.cgContext
  let scale = CGFloat(px) / 1024
  canvas.scaleBy(x: scale, y: scale)
  func rgb(_ c: UInt32) -> CGColor {
    CGColor(
      red: CGFloat(c >> 16) / 255, green: CGFloat((c >> 8) & 0xff) / 255,
      blue: CGFloat(c & 0xff) / 255, alpha: 1)
  }
  func poly(_ points: [(Int, Int)], _ color: UInt32) {
    canvas.beginPath()
    for (i, p) in points.enumerated() {
      let point = CGPoint(x: p.0, y: p.1)
      if i == 0 { canvas.move(to: point) } else { canvas.addLine(to: point) }
    }
    canvas.closePath()
    canvas.setFillColor(rgb(color))
    canvas.fillPath()
  }
  let outline = CGPath(
    roundedRect: CGRect(x: 81, y: 88, width: 862, height: 862), cornerWidth: 205, cornerHeight: 205,
    transform: nil)
  canvas.saveGState()
  canvas.setShadow(
    offset: CGSize(width: 0, height: -15), blur: 32, color: CGColor(gray: 0, alpha: 0.32))
  canvas.addPath(outline)
  canvas.setFillColor(rgb(0xd3b179))
  canvas.fillPath()
  canvas.restoreGState()
  canvas.addPath(outline)
  canvas.clip()
  let bg = CGGradient(
    colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [rgb(0xffedce), rgb(0xf5ca88)] as CFArray,
    locations: [0, 1])!
  canvas.drawLinearGradient(
    bg, start: CGPoint(x: 450, y: 970), end: CGPoint(x: 350, y: 258),
    options: .drawsAfterEndLocation)
  canvas.saveGState()
  canvas.addEllipse(in: CGRect(x: 203, y: 221, width: 618, height: 618))
  canvas.clip()
  let gradient = CGGradient(
    colorsSpace: CGColorSpaceCreateDeviceRGB(),
    colors: [rgb(0xd83d1b), rgb(0xf77130), rgb(0xffac49)] as CFArray,
    locations: [0, .init(0.61), 1])!
  canvas.drawLinearGradient(
    gradient, start: CGPoint(x: 555, y: 854), end: CGPoint(x: 555, y: 365),
    options: .drawsAfterEndLocation)
  for i in 0...6 {
    canvas.clear(CGRect(x: 120, y: 666 - i * 36, width: 790, height: 4 + i))
    canvas.setFillColor(rgb(0xfde6b8))
    canvas.fill(CGRect(x: 120, y: 666 - i * 36, width: 790, height: 4 + i))
  }
  canvas.restoreGState()
  poly(
    [
      (65, 450), (160, 478), (272, 465), (337, 520), (393, 543), (422, 609), (523, 609), (562, 532),
      (614, 519), (652, 471), (746, 448), (807, 536), (886, 536), (955, 464), (973, 169), (58, 145),
    ], 0xa34524)
  poly(
    [
      (65, 472), (183, 453), (284, 423), (356, 433), (421, 539), (451, 530), (490, 488), (528, 424),
      (687, 429), (750, 403), (837, 466), (974, 481), (974, 60), (68, 65),
    ], 0x44382b)
  poly(
    [(55, 370), (250, 398), (459, 384), (524, 387), (676, 400), (973, 370), (976, 65), (43, 65)],
    0x23332e)
  poly([(467, 386), (537, 386), (888, 67), (109, 67)], 0xe7b974)
  poly([(477, 386), (526, 386), (823, 67), (186, 67)], 0x383933)
  poly([(499, 376), (505, 376), (506, 348), (496, 348)], 0xffdf94)
  poly([(493, 322), (510, 322), (514, 268), (490, 268)], 0xffdf94)
  poly([(486, 219), (518, 219), (533, 81), (470, 81)], 0xffdf94)
  for (x, y) in [(168, 351), (815, 348)] {
    canvas.setFillColor(rgb(0x21322d))
    canvas.fill(CGRect(x: x, y: y, width: 20, height: 218))
    canvas.fill(CGRect(x: x - 52, y: y + 184, width: 123, height: 14))
    canvas.fill(CGRect(x: x - 40, y: y + 157, width: 99, height: 11))
  }
  canvas.addPath(outline)
  canvas.setLineWidth(7)
  canvas.setStrokeColor(CGColor(gray: 1, alpha: 0.38))
  canvas.strokePath()
  NSGraphicsContext.restoreGraphicsState()
  try target.representation(using: .png, properties: [:])!.write(to: path, options: .atomic)
}
let folder = URL(fileURLWithPath: CommandLine.arguments[1])
try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
for size in [16, 32, 128, 256, 512] {
  for scale in [1, 2] {
    let name = "icon_\(size)x\(size)" + (scale == 1 ? "" : "@2x") + ".png"
    try draw(size * scale, path: folder.appendingPathComponent(name))
  }
}
