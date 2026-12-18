import SwiftUI

@main struct RelayApp:App {
    var body: some Scene {WindowGroup {
        Group {
            if let pair=Self.startPair {
                SharedReceipts(pair:pair)
            } else {
                Inbox()
            }
        }.preferredColorScheme(.light)
    }}
}
extension RelayApp {
    static var startPair:[String]? {
        let args = CommandLine.arguments
        guard let i = args.firstIndex(of:"--receipts"), i+2<args.count else {return nil}
        let pair = Array(args[i+1...i+2])
        guard pair[0] != pair[1], pair.allSatisfy({ $0.count==66 && $0.hasPrefix("0x") && $0.dropFirst(2).utf8.allSatisfy({ (48...57).contains($0) || (97...102).contains($0) }) }) else {return nil}
        return pair
    }
}

struct SharedReceipts:View {
    let pair:[String]
    @Environment(\.openURL) private var openURL
    @State private var failed = false
    var body:some View {
        NavigationStack{
            ScrollView{
                VStack(alignment:.leading,spacing:20){
                    Label("Robinhood Chain",systemImage:"link").font(.headline).foregroundStyle(.blue)
                    Text("Shared transfers").font(.title.bold())
                    ForEach(pair,id:\.self){hash in
                        Button{
                            failed=false
                            openURL(URL(string:"mobylah-tide://receipt/"+hash)!){ ok in failed = !ok }
                        } label:{
                            VStack(alignment:.leading,spacing:12){
                                Text("MOBYLAH transfer").font(.headline).foregroundStyle(.primary)
                                Text([String(hash.prefix(22)),String(hash.dropFirst(22).prefix(22)),String(hash.suffix(22))].joined(separator:"\n"))
                                    .font(.system(.callout,design:.monospaced)).lineLimit(3).minimumScaleFactor(0.6).foregroundStyle(.secondary)
                                Label("Open in Tide",systemImage:"arrow.up.forward.app").font(.headline).foregroundStyle(.blue)
                            }.frame(maxWidth:.infinity,alignment:.leading).padding(18)
                                .background(Color(.secondarySystemBackground),in:RoundedRectangle(cornerRadius:22))
                        }.buttonStyle(.plain).accessibilityLabel(Text(verbatim:"Open MOBYLAH transfer ending "+hash.suffix(8)+" in Tide"))
                    }
                    if failed {Text("Could not open Tide.").foregroundStyle(.red)}
                }.padding(22).frame(maxWidth:580)
            }.navigationTitle("Relay")
        }
    }
}
struct Inbox:View {
    @Environment(\.openURL) private var openURL
    @State private var failed=false
    let hash="0xc8e1d14c2c0452708fb1ace4be996d89c373113f282fb4e48f0ef6e725988056"
    var body:some View {
        NavigationStack {
            ScrollView {
                VStack(alignment:.leading,spacing:20) {
                    Label("Robinhood Chain",systemImage:"link").font(.headline).foregroundStyle(.blue)
                    Text("MOBYLAH transfer").font(.title.bold())
                    Text("A public transaction shared with you").foregroundStyle(.secondary)
                    Text([String(hash.prefix(22)),String(hash.dropFirst(22).prefix(22)),String(hash.suffix(22))].joined(separator:"\n"))
                        .font(.system(.callout,design:.monospaced)).lineLimit(3).minimumScaleFactor(0.6)
                        .accessibilityLabel(Text(verbatim:hash))
                    Button {go(hash)} label:{
                        Label("Open in Tide",systemImage:"arrow.up.forward.app").font(.headline).frame(maxWidth:.infinity,minHeight:42)
                    }.buttonStyle(.borderedProminent)
                    if failed {Text("Could not open Tide.").foregroundStyle(.red)}
                    Divider()
                    Text("Link diagnostics").font(.headline)
                    Button("Try malformed link") {go("bad-link")}.frame(minHeight:48)
                    Button("Try missing receipt") {go("0x"+String(repeating:"0",count:64))}.frame(minHeight:48)
                }.padding(24).frame(maxWidth:580)
            }.navigationTitle("Relay")
        }
    }
    func go(_ part:String){
        failed=false
        openURL(URL(string:"mobylah-tide://receipt/"+part)!) {ok in failed = !ok}
    }
}
