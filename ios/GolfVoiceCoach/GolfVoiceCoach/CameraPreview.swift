import AVFoundation
import SwiftUI
import UIKit

/// The live camera picture, shown whole (never cropped) so the skeleton
/// drawn over it lines up.
struct CameraPreview: UIViewRepresentable {
    let session: AVCaptureSession
    /// Changes when the camera has been set up again.
    let generation: Int

    func makeUIView(context: Context) -> PreviewView {
        let view = PreviewView()
        view.previewLayer.session = session
        view.previewLayer.videoGravity = .resizeAspect
        return view
    }

    func updateUIView(_ view: PreviewView, context: Context) {
        view.turnUpright()
    }
}

final class PreviewView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }

    var previewLayer: AVCaptureVideoPreviewLayer {
        // The layer class is set just above, so this cast cannot fail.
        layer as! AVCaptureVideoPreviewLayer
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        turnUpright()
    }

    func turnUpright() {
        if let connection = previewLayer.connection, connection.isVideoRotationAngleSupported(90) {
            connection.videoRotationAngle = 90
        }
    }
}
