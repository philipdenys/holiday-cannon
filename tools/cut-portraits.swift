import AppKit
import CoreImage
// Cuts one figure out of a drawn sheet: in out x y w h mirror [pockets of paper to clear, by number]
// Used by cut-portraits.sh. macOS only.
let a = CommandLine.arguments
let n = a[3...].map { Int($0)! }
let (x0, y0, w, h, mirror) = (n[0], n[1], n[2], n[3], n[4] == 1)
let scale = 3
let src = NSBitmapImageRep(data: try! Data(contentsOf: URL(fileURLWithPath: a[1])))!.cgImage!
let crop = src.cropping(to: CGRect(x: x0, y: y0, width: w, height: h))!
let W = w * scale, H = h * scale
let space = CGColorSpace(name: CGColorSpace.sRGB)!
// Lanczos enlargement keeps the ink lines crisp.
let ci = CIImage(cgImage: crop).clampedToExtent().applyingFilter("CILanczosScaleTransform", parameters: ["inputScale": scale, "inputAspectRatio": 1])
  .applyingFilter("CIUnsharpMask", parameters: ["inputRadius": 3.0, "inputIntensity": 0.7])
let big = CIContext().createCGImage(ci, from: CGRect(x: 0, y: 0, width: W, height: H), format: .RGBA8, colorSpace: space)!
var px = [UInt8](repeating: 0, count: W * H * 4)
let info = CGImageAlphaInfo.premultipliedLast.rawValue
let ctx = CGContext(data: &px, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: space, bitmapInfo: info)!
ctx.draw(big, in: CGRect(x: 0, y: 0, width: W, height: H))
let bg = (0..<3).map { Double(px[(4 * W + 4) * 4 + $0]) }
func dist(_ i: Int) -> Double { (0..<3).map { abs(Double(px[i * 4 + $0]) - bg[$0]) }.max()! }
// Paper reachable from the edges is background; paper-coloured parts inside the ink stay.
var out = [Bool](repeating: false, count: W * H)
var stack: [Int] = []
for x in 0..<W { stack.append(x) }
for y in 0..<H { stack.append(y * W); stack.append(y * W + W - 1) }
while let i = stack.popLast() {
  if out[i] || dist(i) > 26 { continue }
  out[i] = true
  let x = i % W, y = i / W
  if x > 0 { stack.append(i - 1) }; if x < W - 1 { stack.append(i + 1) }
  if y > 0 { stack.append(i - W) }; if y < H - 1 { stack.append(i + W) }
}
// Pockets of paper enclosed by ink: list them, and clear those asked for.
let wanted = Set(n.dropFirst(5))
var seen = out
var id = 0
for s in 0..<(W * H) where !seen[s] && dist(s) <= 14 {
  var part: [Int] = [], todo = [s]
  while let i = todo.popLast() {
    if seen[i] || dist(i) > 14 { continue }
    seen[i] = true; part.append(i)
    let x = i % W, y = i / W
    if x > 0 { todo.append(i - 1) }; if x < W - 1 { todo.append(i + 1) }
    if y > 0 { todo.append(i - W) }; if y < H - 1 { todo.append(i + W) }
  }
  if part.count < 60 { continue }
  id += 1
  let cx = part.map { $0 % W }.reduce(0, +) / part.count / scale, cy = part.map { $0 / W }.reduce(0, +) / part.count / scale
  if wanted.contains(id) {
    for i in part { out[i] = true }
    for _ in 0..<6 { let edge = part.flatMap { i in [i - 1, i + 1, i - W, i + W].filter { $0 >= 0 && $0 < W * H && !out[$0] && dist($0) <= 40 } }
      for i in edge where !out[i] { out[i] = true; part.append(i) } }
  }
  else { let m = (0..<3).map { c in Int((part.map { Double(px[$0 * 4 + c]) }.reduce(0, +) / Double(part.count) - bg[c]).rounded()) }
    if part.count > 300 { print("\(a[2].split(separator: "/").last!) \(id): \(part.count) px at \(cx),\(cy) off by \(m)") } }
}
// A neighbour's fingertip may reach into the picture: keep only the largest figure.
var known = out, best: [Int] = []
for s in 0..<(W * H) where !known[s] {
  var part: [Int] = [], todo = [s]
  known[s] = true
  while let i = todo.popLast() {
    part.append(i)
    let x = i % W, y = i / W
    for (ok, j) in [(x > 0, i - 1), (x < W - 1, i + 1), (y > 0, i - W), (y < H - 1, i + W)] where ok && !known[j] { known[j] = true; todo.append(j) }
  }
  if part.count > best.count { swap(&part, &best) }
  for i in part { out[i] = true }
}
// Two pixels in from the edge the paper still shines through the ink: take it out again.
var res = px
for y in 0..<H { for x in 0..<W {
  let i = y * W + x
  if out[i] { for c in 0..<4 { res[i * 4 + c] = 0 }; continue }
  var near = false
  for dy in -3...3 { for dx in -3...3 { let X = x + dx, Y = y + dy
    if X >= 0, X < W, Y >= 0, Y < H, out[Y * W + X] { near = true } } }
  if !near { continue }
  let alpha = min(1, dist(i) / 130)
  for c in 0..<3 {
    let v = (Double(px[i * 4 + c]) - bg[c] * (1 - alpha)) 
    res[i * 4 + c] = UInt8(max(0, min(255 * alpha, v)))
  }
  res[i * 4 + 3] = UInt8(255 * alpha)
} }
let made = CGContext(data: &res, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: space, bitmapInfo: info)!.makeImage()!
let final = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: space, bitmapInfo: info)!
if mirror { final.translateBy(x: CGFloat(W), y: 0); final.scaleBy(x: -1, y: 1) }
final.draw(made, in: CGRect(x: 0, y: 0, width: W, height: H))
try! NSBitmapImageRep(cgImage: final.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
