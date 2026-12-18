import SwiftUI

@main
struct LineupApp: App {
    var body: some Scene {
        WindowGroup { VenueDoor() }
    }
}

struct VenueDoor: View {
    @State private var code = ""
    @State private var admitted: [String] = []
    @State private var status = "Ready to scan"

    private let seats = 2
    private let tickets = ["A17", "B24", "C36"]

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            Label("LINEUP    /    STAGE 01", systemImage: "waveform")
                .font(.subheadline.bold().monospaced())
                .foregroundStyle(.indigo)
            Text("Soundcheck").font(.system(size: 43, weight: .bold, design: .rounded))
            VStack(alignment: .leading, spacing: 16) {
                Text("Inside: \(admitted.count) of \(seats)")
                    .font(.title.bold().monospacedDigit())
                ProgressView(value: Double(admitted.count), total: Double(seats)).tint(.mint)
                Text(status).font(.headline)
            }
            .padding(24)
            .foregroundStyle(.white)
            .background(Color.indigo.gradient, in: RoundedRectangle(cornerRadius: 26))
            TextField("Ticket code", text: $code)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .accessibilityIdentifier("ticket")
                .padding().background(.quaternary, in: RoundedRectangle(cornerRadius: 14))
            Button(action: checkIn) {
                Text("Check in").fontWeight(.semibold).frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent).controlSize(.large).tint(.indigo)
            Button("Undo last entry") {
                if let removed = admitted.popLast() { status = "Removed " + removed }
            }.disabled(admitted.isEmpty)
            Spacer()
        }.padding(24)
    }

    private func checkIn() {
        let value = code.uppercased()
        code = ""
        if !tickets.contains(value) { status = "Unknown ticket" }
        else if admitted.contains(value) { status = "Already inside" }
        else if admitted.count == seats { status = "At capacity" }
        else { admitted.append(value); status = "Welcome " + value }
    }
}
