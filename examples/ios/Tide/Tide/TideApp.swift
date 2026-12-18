import SwiftUI

@main struct TideApp: App {
    @StateObject private var model = TideModel()
    var body: some Scene {
        WindowGroup {
            PortfolioView(model:model)
                .preferredColorScheme(.light)
                .environment(\.locale,Locale(identifier:"en_US"))
                .tint(.tide)
                .onOpenURL { model.handle($0) }
                .task { model.restore() }
        }
    }
}

enum Page: Hashable { case receipt(String), details(String), badLink }
enum Modal: String, Identifiable {
    case search, accounts
    var id: String {rawValue}
}

@MainActor final class TideModel: ObservableObject {
    @Published var path = [Page]()
    @Published var modal: Modal?
    @Published var pending = false
    @Published var message: String?
    @Published var inputError: String?
    @Published var loadingReceipt = false
    @Published var receiptError: String?
    @Published var receipt: Receipt?
    @Published private(set) var saved = [Balance]()
    private var refreshTask: Task<Void,Never>?
    private var receiptTask: Task<Void,Never>?
    private var started = false
    private let key = "tide.profiles.v1"
    var current: Balance? { saved.first }
    init() {
        if let data = UserDefaults.standard.data(forKey:key),
           let a = try? JSONDecoder().decode([Balance].self, from:data) {
            saved = a.filter {RH.valid($0.address,40)}
        }
    }
    func restore() {
        if started {return}
        started = true
        if let address = current?.address { watch(address) }
    }
    private func persist() {
        if let data = try? JSONEncoder().encode(saved) {UserDefaults.standard.set(data, forKey:key)}
    }
    func handle(_ url: URL) {
        modal = nil
        #if BREAK_LINK
        path = []
        #else
        guard let tx = try? RH.route(url) else { path = [.badLink]; return }
        open(tx)
        #endif
    }
    func open(_ hash: String) {
        modal = nil
        receiptTask?.cancel()
        receipt = nil
        receiptError = nil
        loadingReceipt = true
        path = [.receipt(hash)]
        receiptTask = Task {
            do {
                let value = try await Chain.receipt(hash)
                if Task.isCancelled {return}
                receipt = value
            } catch {
                if Task.isCancelled { return }
                receiptError = (error as? TideError ?? .offline).rawValue
            }
            loadingReceipt = false
        }
    }
    func lookup(_ value: String) {
        let q = value.trimmingCharacters(in:.whitespacesAndNewlines).lowercased()
        inputError = nil
        if let tx=RH.lookupHash(q) { open(tx) }
        else if RH.valid(q,40) { watch(q,fromSearch:true) }
        else { inputError = TideError.invalid.rawValue }
    }
    func remove(_ item: Balance) {
        refreshTask?.cancel()
        saved.removeAll { $0.address == item.address }
        pending = false; message = nil
        persist()
        if saved.isEmpty { modal = nil }
    }
    func watch(_ address:String, fromSearch:Bool = false, moveHome:Bool = false) {
        refreshTask?.cancel()
        message = nil
        inputError = nil
        pending = true
        if moveHome { path = []; modal = nil }
        refreshTask = Task {
            do {
                let data = try await Chain.read(address)
                if Task.isCancelled {return}
                saved.removeAll { $0.address == address }
                saved.insert(data,at:0)
                persist()
                if fromSearch {modal = nil; path = []}
            } catch {
                if Task.isCancelled {return}
                let text = (error as? TideError ?? .offline).rawValue
                if fromSearch { inputError = text }
                else { message = text }
            }
            pending = false
        }
    }
}

extension Color {
    static let ink = Color(red:0.028,green:0.093,blue:0.218)
    static let tide = Color(red:0.015,green:0.337,blue:0.886)
    static let muted = Color(red:0.284,green:0.367,blue:0.49)
    static let wash = Color(red:0.925,green:0.958,blue:1)
}

struct Whale: View {
    var body: some View {
        Image("Whale").resizable().scaledToFit().frame(width:35,height:35).accessibilityHidden(true)
    }
}

struct Primary: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduce
    func makeBody(configuration c:Configuration) -> some View {
        c.label.font(.headline).frame(maxWidth:.infinity,minHeight:54)
            .foregroundStyle(.white).background(Color.tide,in:RoundedRectangle(cornerRadius:18))
            .opacity(enabled ? (c.isPressed ? 0.81 : 1) : 0.48)
            .scaleEffect(c.isPressed && !reduce ? 0.982 : 1)
            .animation(reduce ? nil : .snappy(duration:0.2),value:c.isPressed)
    }
}

struct Lookup: View {
    @ObservedObject var model: TideModel
    @State private var query = ""
    @FocusState private var active: Bool
    var body: some View {
        NavigationStack {
            VStack(alignment:.leading,spacing:18) {
                Text("Public address or MOBYLAH transaction link").font(.headline)
                TextField("0x… or https://…",text:$query,axis:.vertical).focused($active)
                    .font(.system(.body,design:.monospaced)).lineLimit(2...4)
                    .privacySensitive().textInputAutocapitalization(.never).autocorrectionDisabled()
                    .keyboardType(.asciiCapable).padding().background(Color.wash,in:RoundedRectangle(cornerRadius:16))
                    .accessibilityLabel("Public address or transaction link")
                if let error=model.inputError { Text(error).foregroundStyle(.red) }
                Button(model.pending ? "Checking…" : "Look up") {model.lookup(query)}
                    .buttonStyle(Primary()).disabled(model.pending || query.isEmpty)
                Text("Use a public address or a Blockscout or Etherscan transaction link for Robinhood Chain. The public node receives your lookup. Never enter a private key.").font(.footnote).foregroundStyle(Color.muted)
                Spacer()
            }.padding(22).navigationTitle("Look up").navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement:.cancellationAction) {Button("Cancel") { model.modal = nil }} }
        }.foregroundStyle(Color.ink)
    }
}
