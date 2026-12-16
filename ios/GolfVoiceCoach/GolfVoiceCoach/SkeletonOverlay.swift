import SwiftUI

/// Draws the tracked joints over the camera picture, so it is easy to check
/// from the tripod that the coach can see the whole body.
struct SkeletonOverlay: View {
    let sample: PoseSample?
    /// The front camera's preview is a mirror image.
    let mirrored: Bool

    private static let bones: [(BodyJoint, BodyJoint)] = [
        (.leftShoulder, .rightShoulder), (.leftHip, .rightHip),
        (.leftShoulder, .leftHip), (.rightShoulder, .rightHip),
        (.leftShoulder, .leftElbow), (.leftElbow, .leftWrist),
        (.rightShoulder, .rightElbow), (.rightElbow, .rightWrist),
        (.leftHip, .leftKnee), (.leftKnee, .leftAnkle),
        (.rightHip, .rightKnee), (.rightKnee, .rightAnkle),
        (.neck, .nose),
    ]

    var body: some View {
        Canvas { context, size in
            guard let sample, sample.aspect > 0 else { return }
            // Where the picture sits inside this view when shown whole.
            var width = size.width
            var height = width / sample.aspect
            if height > size.height {
                height = size.height
                width = height * sample.aspect
            }
            let left = (size.width - width) / 2
            let top = (size.height - height) / 2

            func place(_ joint: BodyJoint) -> CGPoint? {
                guard let point = sample.point(joint) else { return nil }
                var across = point.x / sample.aspect
                if mirrored { across = 1 - across }
                return CGPoint(x: left + across * width, y: top + (1 - point.y) * height)
            }

            var lines = Path()
            for (from, to) in Self.bones {
                if let a = place(from), let b = place(to) {
                    lines.move(to: a)
                    lines.addLine(to: b)
                }
            }
            context.stroke(lines, with: .color(.green), lineWidth: 3)

            for joint in BodyJoint.allCases {
                guard let center = place(joint) else { continue }
                let dot = CGRect(x: center.x - 4, y: center.y - 4, width: 8, height: 8)
                let isHand = joint == .leftWrist || joint == .rightWrist
                context.fill(Path(ellipseIn: dot), with: .color(isHand ? .yellow : .white))
            }
        }
        .allowsHitTesting(false)
    }
}
