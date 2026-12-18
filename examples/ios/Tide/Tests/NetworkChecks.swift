import Foundation
@main struct NetworkChecks {
    static func main() throws {
        var count=0
        func expect(_ label:String, _ test:@autoclosure () throws -> Bool) throws {
            guard try test() else {fatalError(label)}
            count += 1
            print("PASS",label)
        }
        let hash=RH.sample
        let dead="0x"+String(repeating:"0",count:36)+"dead"
        let word="0x"+String(repeating:"0",count:60)+"dead"
        let key=String(repeating:"0",count:64)
        let amount="0x0000000000000000000000000000000000000000000d036774d385f460982597"
        let topics=[RH.transfer,word,word]
        let log=Receipt.Event(address:RH.token,data:amount,topics:topics,removed:false)
        func decode(_ logs:[Receipt.Event], tx:String=RH.sample, status:String="0x1")throws ->Receipt {
            try Receipt(.init(transactionHash:tx,status:status,blockNumber:"0x8662114",logs:logs),hash:hash,decimals:18)
        }
        try expect("Decode 256-bit value", RH.exact("0x"+String(repeating:"f",count:64),decimals:0)=="115792089237316195423570985008687907853269984665640564039457584007913129639935")
        try expect("Transfer amount",decode([log]).quantity=="15732111.187297793415325079")
        try expect("Recipient",decode([log]).receiver==dead)
        try expect("Block",decode([log]).block==140910868)
        try expect("1 wei",RH.exact("0x1",decimals:18)=="0.000000000000000001")
        try expect("Tiny amount",RH.compact("0.000000000000000001")=="<0.00001")
        try expect("Zero",RH.exact("0x"+key,decimals:18)=="0")
        try expect("Out of range", (try? RH.exact("0x"+key+"a",decimals:18))==nil)
        try expect("Malformed amount",(try? RH.exact("0x#",decimals:18))==nil)
        try expect("Wrong transaction",(try? decode([log],tx:"0x"+key))==nil)
        try expect("Reverted transfer",(try? decode([log],status:"0x0"))==nil)
        try expect("Unrelated event",(try? decode([]))==nil)
        try expect("Foreign contract",(try? decode([.init(address:dead,data:amount,topics:topics,removed:false)]))==nil)
        try expect("Removed event",(try? decode([.init(address:RH.token,data:amount,topics:topics,removed:true)]))==nil)
        try expect("Multiple events",(try? decode([log,log]))==nil)
        try expect("Incomplete data",(try? decode([.init(address:RH.token,data:"0x1",topics:topics,removed:false)]))==nil)
        try expect("Bad event shape",(try? decode([.init(address:RH.token,data:amount,topics:[RH.transfer,word],removed:nil)]))==nil)
        let link="mobylah-tide://receipt/"+hash
        try expect("Real app link",RH.route(URL(string:link)!)==hash)
        for invalid in [link+"?x=1",link+"#a",link+"/",link+"0","mobylah-tide://account/"+hash, "https://receipt/"+hash,"mobylah-tide://receipt/bad-link"] {
            try expect("Reject unrelated link",(try? RH.route(URL(string:invalid)!))==nil)
        }
        try expect("No bare 32 byte input",RH.lookupHash(hash)==nil)
        try expect("Reject untrusted host",RH.lookupHash("https://example.org/tx/"+hash)==nil)
        try expect("Reject query",RH.lookupHash("https://robin.etherscan.io/tx/"+hash+"?data")==nil)
        try expect("Read explorer link",RH.lookupHash("https://robinhoodchain.blockscout.com/tx/"+hash)==hash)
        try expect("Read explorer link 2",RH.lookupHash("https://robin.etherscan.io/tx/"+hash)==hash)
        print("Checks passed",count)
    }
}
