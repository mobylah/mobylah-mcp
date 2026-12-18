import SwiftUI

struct HexText: UIViewRepresentable {
    let value:String
    func makeUIView(context:Context)->UILabel {
        let label=UILabel()
        label.numberOfLines=0
        label.lineBreakMode = .byCharWrapping
        label.adjustsFontForContentSizeCategory=true
        label.font = UIFontMetrics(forTextStyle:.callout).scaledFont(for:.monospacedSystemFont(ofSize:15,weight:.medium))
        label.setContentCompressionResistancePriority(.defaultLow,for:.horizontal)
        label.textColor = UIColor(Color.ink)
        label.isAccessibilityElement=true
        return label
    }
    func updateUIView(_ label:UILabel,context:Context){label.text=value;label.accessibilityLabel=value}
    func sizeThatFits(_ proposal:ProposedViewSize,uiView:UILabel,context:Context)->CGSize? {
        guard let width=proposal.width,width>0,width.isFinite else {return nil}
        return CGSize(width:width,height:uiView.sizeThatFits(.init(width:width,height:.greatestFiniteMagnitude)).height)
    }
}

struct Field: View {
    let title, value: String
    init(_ title:String,_ value:String){self.title=title;self.value=value}
    var body: some View {
        VStack(alignment:.leading,spacing:6) {
            Text(title).foregroundStyle(Color.muted).font(.subheadline)
            if value.hasPrefix("0x") {
                HexText(value:value).contextMenu{
                    Button("Copy "+title.lowercased(),systemImage:"doc.on.doc"){UIPasteboard.general.string=value}
                }
            } else {
                Text(value).font(.system(.callout,design:.monospaced).weight(.medium))
                    .textSelection(.enabled).fixedSize(horizontal:false,vertical:true)
            }
        }.frame(maxWidth:.infinity,alignment:.leading)
    }
}

struct AddressDetails:View {
    let balance:Balance
    var body:some View {
        ScrollView {
            VStack(alignment:.leading,spacing:20) {
                NetworkLabel()
                Field("Public address",balance.address)
                Divider()
                Field("ETH",balance.eth)
                Field("MOBYLAH",balance.mobylah)
                Field("Token contract",RH.token)
                Field("Block",String(balance.block))
                Text(balance.time.formatted(date:.abbreviated,time:.standard)).foregroundStyle(Color.muted)
            }.padding(22).frame(maxWidth:580)
        }.navigationTitle("Balance details").navigationBarTitleDisplayMode(.inline)
    }
}

struct ReceiptView:View {
    @ObservedObject var model: TideModel
    let tx: String
    var body:some View {
        ScrollView {
            VStack(alignment:.leading,spacing:18){
                NetworkLabel()
                if let r=model.receipt,r.tx==tx {
                    #if BASELINE
                    Field("Transfer amount",r.quantity+" MOBYLAH")
                    Button("Watch sender"){model.watch(r.sender,moveHome:true)}.buttonStyle(Primary())
                    #else
                    Banner(name:"MOBYLAH transferred",value:RH.compact(r.quantity,places:4),note:"Block "+String(r.block)+"  ·  Successful")
                    #endif
                    HStack(spacing:12) {
                        VStack(spacing:0){
                            Image(systemName:"circle.circle.fill")
                            Rectangle().frame(width:1.5,height:43)
                            Image(systemName:"arrow.down.circle.fill")
                        }.font(.title3).foregroundStyle(Color.tide).accessibilityHidden(true)
                        VStack(alignment:.leading,spacing:14){
                            party("From",r.sender)
                            party("To",r.receiver)
                        }
                        Spacer()
                    }.padding(.vertical,2)
                    #if !BASELINE
                    HStack(spacing:12) {
                        Button(model.current?.address == r.sender ? "View sender" : "Watch sender"){
                            model.watch(r.sender,moveHome:true)
                        }.buttonStyle(Primary())
                        Button(model.current?.address == r.receiver ? "View recipient" : "Watch recipient"){
                            model.watch(r.receiver,moveHome:true)
                        }.font(.headline).frame(maxWidth:.infinity,minHeight:54).background(Color.wash,in:RoundedRectangle(cornerRadius:18))
                    }
                    #endif
                    Divider()
                    Field("Transaction hash",r.tx)
                    Field("Exact amount",r.quantity+" MOBYLAH")
                    Field("Block number",String(r.block))
                    DisclosureGroup("Full addresses"){
                        VStack(spacing:15){
                            Field("From",r.sender)
                            Field("To",r.receiver)
                            Field("Token contract",RH.token)
                        }.padding(.top)
                    }.padding(.vertical,6)
                    #if BASELINE
                    Button("Watch recipient"){model.watch(r.receiver,moveHome:true)}.frame(minHeight:44)
                    #endif
                    ShareLink(item:URL(string:"https://robinhoodchain.blockscout.com/tx/"+tx)!) {
                        Label("Share explorer link",systemImage:"square.and.arrow.up")
                    }.frame(minHeight:44)
                } else if let err=model.receiptError {
                    Text(err).font(.headline)
                    Field("Transaction hash",tx)
                    Button("Retry"){model.open(tx)}.buttonStyle(Primary())
                } else {
                    ProgressView("Reading the receipt…").frame(maxWidth:.infinity,minHeight:164)
                }
            }.padding(21).frame(maxWidth:580).frame(maxWidth:.infinity)
        }.navigationTitle("Transfer receipt").navigationBarTitleDisplayMode(.inline)
    }
    func party(_ label:String,_ addr:String)->some View {
        VStack(alignment:.leading,spacing:3){
            Text(label).foregroundStyle(Color.muted).font(.subheadline)
            Text(RH.short(addr)).font(.system(.headline,design:.monospaced))
        }
    }
}
