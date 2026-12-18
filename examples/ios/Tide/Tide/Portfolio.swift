import SwiftUI

struct Swell: Shape {
    let phase: Double
    func path(in rect:CGRect) -> Path {
        Path { p in
            let w=rect.width,h=rect.height
            p.move(to:CGPoint(x:0,y:h))
            p.addLine(to:CGPoint(x:0,y:h*(0.72-phase)))
            p.addCurve(to:CGPoint(x:w,y:h*(0.2+phase)),control1:CGPoint(x:w*0.5,y:h*(1.04-phase)),control2:CGPoint(x:w*0.67,y:0))
            p.addLine(to:CGPoint(x:w,y:h))
            p.closeSubpath()
        }
    }
}

struct Ocean: View {
    var body: some View {
        ZStack {
            LinearGradient(colors:[Color(red:0.025,green:0.29,blue:0.9),Color(red:0.02,green:0.14,blue:0.57)],startPoint:.topLeading,endPoint:.bottomTrailing)
            ForEach(0..<7,id:\.self) { i in
                let wave = Swell(phase:Double(i)*0.057)
                wave.fill(LinearGradient(colors:[Color.cyan.opacity(0.1),Color.blue.opacity(0.11),Color.cyan.opacity(0.24)],startPoint:.leading,endPoint:.trailing))
                wave.stroke(.white.opacity(0.16),lineWidth:0.8)
            }
        }.accessibilityHidden(true)
    }
}

struct Banner: View {
    let name,value,note:String
    var body: some View {
        VStack(alignment:.leading,spacing:8){
            Text(name).font(.subheadline.weight(.medium))
            Text(value).font(.system(size:41,weight:.semibold,design:.rounded)).tracking(-1.2)
                .lineLimit(1).minimumScaleFactor(0.48).monospacedDigit()
            Text(note).font(.subheadline.weight(.medium)).padding(.top,20)
        }.padding(22).frame(maxWidth:.infinity,alignment:.leading).foregroundStyle(.white)
            .background(Ocean()).clipShape(RoundedRectangle(cornerRadius:28,style:.continuous))
    }
}

struct NetworkLabel: View {
    var body: some View {
        HStack(spacing:7){
            Image(systemName:"point.3.connected.trianglepath.dotted").foregroundStyle(Color.tide).accessibilityHidden(true)
            Text("Robinhood Chain").fontWeight(.medium)
            Text("·  Mainnet").foregroundStyle(Color.muted)
        }.font(.subheadline)
    }
}

struct PortfolioView: View {
    @ObservedObject var model: TideModel
    var body: some View {
        NavigationStack(path:$model.path) {
            ScrollView {
                VStack(alignment:.leading,spacing:22) {
                    HStack {
                        Whale()
                        Text("Tide").font(.system(size:30,weight:.bold,design:.rounded))
                        Spacer()
                        if !model.saved.isEmpty {
                            Button {model.modal = .accounts} label:{ Image(systemName:"person.2").frame(width:46,height:46) }.accessibilityLabel("Watchlist")
                        }
                        Button {model.inputError=nil;model.modal = .search} label:{
                            Image(systemName:"magnifyingglass").font(.title3.weight(.medium))
                                .foregroundStyle(Color.tide).frame(width:46,height:46).background(Color.wash,in:Circle())
                        }.accessibilityLabel("Look up an address")
                    }
                    NetworkLabel()
                    if let b=model.current {
                        Button {model.path.append(.details(b.address))} label:{
                            Banner(name:RH.short(b.address),value:RH.compact(b.eth,places:7)+" ETH",note:"Block "+String(b.block)+"  ·  Watch only")
                        }.accessibilityLabel("View address "+RH.short(b.address))
                        assets(b)
                    } else {
                        Banner(name:"Mobylah  /  Watch only",value:"Follow a wallet",note:"ETH and MOBYLAH balances")
                        Button("Watch a public address") {model.inputError=nil;model.modal = .search}.buttonStyle(Primary())
                    }
                    if model.pending { ProgressView("Reading balances…") }
                    if let error=model.message {
                        Text(error+(model.current == nil ? "" : " Showing the last saved snapshot.")).font(.callout).foregroundStyle(Color.red)
                    }
                    featured
                    Text("Watch ETH and MOBYLAH on Robinhood Chain. No wallet connection required.").multilineTextAlignment(.center).font(.footnote).foregroundStyle(Color.muted).frame(maxWidth:.infinity)
                }.padding(.horizontal,21).padding(.vertical,12).frame(maxWidth:580).frame(maxWidth:.infinity)
            }.background(LinearGradient(colors:[Color.wash.opacity(0.7),.white,.white],startPoint:.top,endPoint:.bottom).ignoresSafeArea())
                .toolbar(.hidden,for:.navigationBar)
                .navigationDestination(for:Page.self) { page in
                    switch page {
                    case .receipt(let tx): ReceiptView(model:model,tx:tx)
                    case .badLink: ContentUnavailableView("Invalid link",systemImage:"link.badge.plus",description:Text(TideError.link.rawValue))
                    case .details(let addr):
                        if let b=model.saved.first(where:{$0.address==addr}) { AddressDetails(balance:b) }
                    }
                }
        }
        .sheet(item:$model.modal){ item in
            switch item {
            case .search: Lookup(model:model)
            case .accounts: accounts
            }
        }
        .foregroundStyle(Color.ink)
    }

    func assets(_ b:Balance) -> some View {
        VStack(spacing:0){
            HStack {
                Text("Assets").font(.title2.bold())
                Spacer()
                Button {model.watch(b.address)} label:{
                    Label("Refresh",systemImage:"arrow.clockwise").font(.subheadline.weight(.medium)).frame(minHeight:44)
                }.disabled(model.pending)
            }
            ForEach(["ETH","MOBYLAH"],id:\.self) { symbol in
                let value = symbol == "ETH" ? b.eth : b.mobylah
                Button { model.path.append(.details(b.address)) } label:{
                    HStack(spacing:12) {
                        ZStack { Circle().fill(Color.wash)
                            if symbol == "ETH" {Image(systemName:"diamond.inset.filled").font(.title2).foregroundStyle(Color.indigo)}
                            else {Whale()}
                        }.frame(width:44,height:44)
                        Text(symbol).font(.headline)
                        Spacer()
                        Text(RH.compact(value,places:7)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.55)
                        Image(systemName:"chevron.right").font(.footnote).foregroundStyle(Color.muted)
                    }.padding(.vertical,12).contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityLabel(symbol+" balance "+value)
                Divider()
            }
        }
    }
    var featured: some View {
        VStack(alignment:.leading,spacing:12){
            Text("Featured receipt").font(.title2.bold())
            Button { model.open(RH.sample) } label:{
                HStack(spacing:12){
                    Whale()
                    VStack(alignment:.leading,spacing:4){
                        Text("MOBYLAH transfer").font(.headline)
                        Text(RH.short(RH.sample)).font(.system(.footnote,design:.monospaced)).foregroundStyle(Color.muted)
                    }
                    Spacer()
                    Image(systemName:"arrow.up.right").foregroundStyle(Color.tide)
                }.padding(17).background(Color.wash,in:RoundedRectangle(cornerRadius:20))
            }.buttonStyle(.plain).accessibilityLabel("Open MOBYLAH transfer")
        }
    }
    var accounts: some View {
        NavigationStack {
            List {
                ForEach(model.saved,id:\.address){ b in
                    Button { model.watch(b.address,moveHome:true) } label:{
                        HStack {
                            Text(RH.short(b.address)).monospaced()
                            Spacer()
                            if model.current?.address==b.address { Image(systemName:"checkmark.circle.fill") }
                        }.frame(minHeight:44)
                    }.swipeActions {Button("Remove",role:.destructive){ model.remove(b) }}
                }
            }.navigationTitle("Watchlist")
                .toolbar {ToolbarItem(placement:.confirmationAction){Button("Done"){model.modal=nil}}}
        }
    }
}
