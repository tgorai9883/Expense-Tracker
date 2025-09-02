import * as cdk from "aws-cdk-lib";
import { Peer, Port, SecurityGroup, Subnet, Vpc } from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";
import { RetentionDays } from "aws-cdk-lib/aws-logs";
import { DockerImageAsset, Platform } from "aws-cdk-lib/aws-ecr-assets";
import path from "path";
import {
  Cluster,
  ContainerImage,
  FargateService,
  FargateTaskDefinition,
  LogDriver,
  LogDrivers,
} from "aws-cdk-lib/aws-ecs";
import {
  ApplicationLoadBalancer,
  ApplicationProtocol,
  ApplicationTargetGroup,
  TargetType,
} from "aws-cdk-lib/aws-elasticloadbalancingv2";
import {
  ARecord,
  PrivateHostedZone,
  RecordTarget,
} from "aws-cdk-lib/aws-route53";
import { LoadBalancerTarget } from "aws-cdk-lib/aws-route53-targets";

export class ExpenseBackendServicesStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = Vpc.fromLookup(this, "VpcImported", {
      vpcId: cdk.aws_ssm.StringParameter.valueFromLookup(this, "VpcId"),
    });

    const privateHostedZone = new PrivateHostedZone(this, "PrivateHostedZone", {
      zoneName: "public",
      vpc: vpc,
    });

    const privateSubnet1 = Subnet.fromSubnetId(
      this,
      "PrivateSubnet1",
      cdk.aws_ssm.StringParameter.valueFromLookup(this, "PrivateSubnet-0")
    );
    const privateSubnet2 = Subnet.fromSubnetId(
      this,
      "PrivateSubnet2",
      cdk.aws_ssm.StringParameter.valueFromLookup(this, "PrivateSubnet-1")
    );

    const publicSubnet1 = Subnet.fromSubnetId(
      this,
      "PublicSubnet1",
      cdk.aws_ssm.StringParameter.valueFromLookup(this, "PublicSubnet-0")
    );

    const publicSubnet2 = Subnet.fromSubnetId(
      this,
      "PublicSubnet2",
      cdk.aws_ssm.StringParameter.valueFromLookup(this, "PublicSubnet-1")
    );

    const nlbDnsName = cdk.aws_ssm.StringParameter.valueFromLookup(
      this,
      "ExpenseTrackerServicesNLB"
    );

    const servicesSecurityGroup = new SecurityGroup(
      this,
      "BackendServicesSecurityGroup",
      {
        vpc,
        allowAllOutbound: true,
      }
    );

    const kongSecurityGroup = new SecurityGroup(this, "KongSecurityGroup", {
      vpc,
      allowAllOutbound: true,
      description: "Secuirity Group for KONG",
    });

    const authServiceImage = new DockerImageAsset(this, "AuthServiceImage", {
      directory: path.join(__dirname, "..", "..", "AuthService"),
      // platform: Platform.LINUX_AMD64,
    });

    const kongServiceImage = new DockerImageAsset(this, "KongServiceImage", {
      directory: path.join(__dirname, "..", "..", "kong"),
    });

    const userServiceImage = new DockerImageAsset(this, "UserServiceImage", {
      directory: path.join(__dirname, "..", "..", "UserService"),
    });

    const expenseServiceImage = new DockerImageAsset(
      this,
      "ExpenseServiceImage",
      {
        directory: path.join(__dirname, "..", "..", "ExpenseService"),
      }
    );

    const dsServiceImage = new DockerImageAsset(this, "DsServiceImage", {
      directory: path.join(__dirname, "..", "..", "dsService"),
    });

    const cluster = new Cluster(this, "ExpenseBackendCluster", {
      vpc: vpc,
    });

    const kongServiceTaskDef = new FargateTaskDefinition(
      this,
      "KongServiceTaskDef",
      {
        memoryLimitMiB: 512,
        cpu: 256,
      }
    );

    const authServiceTaskDef = new FargateTaskDefinition(
      this,
      "AuthServiceTaskDef",
      {
        memoryLimitMiB: 1024,
        cpu: 512,
      }
    );

    const userServiceTaskDef = new FargateTaskDefinition(
      this,
      "UserServiceTaskDef",
      {
        memoryLimitMiB: 1024,
        cpu: 512,
      }
    );

    const expenseServiceTaskDef = new FargateTaskDefinition(
      this,
      "ExpenseServiceTaskDef",
      {
        memoryLimitMiB: 1024,
        cpu: 512,
      }
    );

    const dsServiceTaskDef = new FargateTaskDefinition(
      this,
      "DsServiceTaskDef",
      {
        memoryLimitMiB: 512,
        cpu: 256,
      }
    );

    authServiceTaskDef.addContainer("AuthServiceContainer", {
      image: ContainerImage.fromDockerImageAsset(authServiceImage),
      logging: LogDrivers.awsLogs({
        streamPrefix: "AuthService",
        logRetention: RetentionDays.ONE_DAY,
      }),
      portMappings: [{ containerPort: 9898 }],
      environment: {
        MYSQL_HOST: nlbDnsName,
        MYSQL_PORT: "3306",
        MYSQL_DB: "authservice",
        MYSQL_USER: "user",
        MYSQL_PASSWORD: "password",
        KAFKA_HOST: nlbDnsName,
        KAFKA_PORT: "9092",
      },
    });

    kongServiceTaskDef.addContainer("KongServiceContainer", {
      image: ContainerImage.fromDockerImageAsset(kongServiceImage),
      logging: LogDrivers.awsLogs({
        streamPrefix: "KongService",
        logRetention: RetentionDays.ONE_DAY,
      }),
      portMappings: [{ containerPort: 8000 }, { containerPort: 8001 }],
    });

    userServiceTaskDef.addContainer("UserServiceContainer", {
      image: ContainerImage.fromDockerImageAsset(userServiceImage),
      logging: LogDrivers.awsLogs({
        streamPrefix: "UserService",
        logRetention: RetentionDays.ONE_DAY,
      }),
      portMappings: [{ containerPort: 9810 }],
      environment: {
        MYSQL_HOST: nlbDnsName,
        MYSQL_PORT: "3306",
        MYSQL_DB: "userservice",
        MYSQL_USER: "user",
        MYSQL_PASSWORD: "password",
        KAFKA_HOST: nlbDnsName,
        KAFKA_PORT: "9092",
      },
    });

    expenseServiceTaskDef.addContainer("ExpenseServiceContainer", {
      image: ContainerImage.fromDockerImageAsset(expenseServiceImage),
      logging: LogDrivers.awsLogs({
        streamPrefix: "ExpenseService",
        logRetention: RetentionDays.ONE_DAY,
      }),
      portMappings: [{ containerPort: 9820 }],
      environment: {
        MYSQL_HOST: nlbDnsName,
        MYSQL_PORT: "3306",
        MYSQL_DB: "expenseservice",
        MYSQL_USER: "user",
        MYSQL_PASSWORD: "password",
        KAFKA_HOST: nlbDnsName,
        KAFKA_PORT: "9092",
      },
    });

    dsServiceTaskDef.addContainer("DsServiceContainer", {
      image: ContainerImage.fromDockerImageAsset(dsServiceImage),
      logging: LogDrivers.awsLogs({
        streamPrefix: "DsService",
        logRetention: RetentionDays.ONE_DAY,
      }),
      portMappings: [{ containerPort: 8010 }],
      environment: {
        KAFKA_HOST: nlbDnsName,
        KAFKA_PORT: "9092",
        OPENROUTER_API_KEY:
          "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",
      },
    });

    const authFargateService = new FargateService(this, "AuthFargateService", {
      cluster: cluster,
      taskDefinition: authServiceTaskDef,
      desiredCount: 1,
      securityGroups: [servicesSecurityGroup],
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
      assignPublicIp: false,
      enableExecuteCommand: true,
    });

    const userFargateService = new FargateService(this, "UserFargateService", {
      cluster: cluster,
      taskDefinition: userServiceTaskDef,
      desiredCount: 1,
      securityGroups: [servicesSecurityGroup],
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
      assignPublicIp: false,
      enableExecuteCommand: true,
    });

    const expenseFargateService = new FargateService(
      this,
      "ExpenseFargateService",
      {
        cluster: cluster,
        taskDefinition: expenseServiceTaskDef,
        desiredCount: 1,
        securityGroups: [servicesSecurityGroup],
        vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
        assignPublicIp: false,
        enableExecuteCommand: true,
      }
    );

    const dsFargateService = new FargateService(this, "DsFargateService", {
      cluster: cluster,
      taskDefinition: dsServiceTaskDef,
      desiredCount: 1,
      securityGroups: [servicesSecurityGroup],
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
      assignPublicIp: false,
      enableExecuteCommand: true,
    });

    const authServiceAlb = new ApplicationLoadBalancer(this, "AuthServiceALB", {
      vpc,
      internetFacing: false,
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
    });

    const userServiceAlb = new ApplicationLoadBalancer(this, "UserServiceALB", {
      vpc,
      internetFacing: false,
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
    });

    const expenseServiceAlb = new ApplicationLoadBalancer(
      this,
      "ExpenseServiceALB",
      {
        vpc,
        internetFacing: false,
        vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
      }
    );

    const dsServiceAlb = new ApplicationLoadBalancer(this, "DsServiceALB", {
      vpc,
      internetFacing: false,
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
    });

    const authServiceTargetGroup = new ApplicationTargetGroup(
      this,
      "AuthServiceTargetGroup",
      {
        vpc,
        port: 9898,
        protocol: ApplicationProtocol.HTTP,
        targetType: TargetType.IP,
        healthCheck: {
          path: "/health",
          interval: cdk.Duration.seconds(60),
          timeout: cdk.Duration.seconds(30),
          healthyThresholdCount: 2,
          unhealthyThresholdCount: 3,
          healthyHttpCodes: "200-299",
        },
      }
    );

    const userServiceTargetGroup = new ApplicationTargetGroup(
      this,
      "UserServiceTargetGroup",
      {
        vpc,
        port: 9810,
        protocol: ApplicationProtocol.HTTP,
        targetType: TargetType.IP,
        healthCheck: {
          path: "/health",
          interval: cdk.Duration.seconds(60),
          timeout: cdk.Duration.seconds(30),
          healthyThresholdCount: 2,
          unhealthyThresholdCount: 3,
          healthyHttpCodes: "200-299",
        },
      }
    );

    const expenseServiceTargetGroup = new ApplicationTargetGroup(
      this,
      "ExpenseServiceTargetGroup",
      {
        vpc,
        port: 9820,
        protocol: ApplicationProtocol.HTTP,
        targetType: TargetType.IP,
        healthCheck: {
          path: "/expense/v1/health",
          interval: cdk.Duration.seconds(60),
          timeout: cdk.Duration.seconds(30),
          healthyThresholdCount: 2,
          unhealthyThresholdCount: 3,
          healthyHttpCodes: "200-299",
        },
      }
    );

    const dsServiceTargetGroup = new ApplicationTargetGroup(
      this,
      "DsServiceTargetGroup",
      {
        vpc,
        port: 8010,
        protocol: ApplicationProtocol.HTTP,
        targetType: TargetType.IP,
        healthCheck: {
          path: "/health",
          interval: cdk.Duration.seconds(60),
          timeout: cdk.Duration.seconds(30),
          healthyThresholdCount: 2,
          unhealthyThresholdCount: 3,
          healthyHttpCodes: "200-299",
        },
      }
    );

    authServiceTargetGroup.addTarget(authFargateService);
    userServiceTargetGroup.addTarget(userFargateService);
    expenseServiceTargetGroup.addTarget(expenseFargateService);
    dsServiceTargetGroup.addTarget(dsFargateService);

    authServiceAlb.addListener("AuthServiceListener", {
      port: 80,
      defaultTargetGroups: [authServiceTargetGroup],
    });

    userServiceAlb.addListener("UserServiceListener", {
      port: 80,
      defaultTargetGroups: [userServiceTargetGroup],
    });

    expenseServiceAlb.addListener("ExpenseServiceListener", {
      port: 80,
      defaultTargetGroups: [expenseServiceTargetGroup],
    });

    dsServiceAlb.addListener("DsServiceListener", {
      port: 80,
      defaultTargetGroups: [dsServiceTargetGroup],
    });

    new ARecord(this, "AuthServiceAlbDnsRecord", {
      zone: privateHostedZone,
      recordName: "auth-service-alb",
      target: RecordTarget.fromAlias(new LoadBalancerTarget(authServiceAlb)),
    });

    new ARecord(this, "UserServiceAlbDnsRecord", {
      zone: privateHostedZone,
      recordName: "user-service-alb",
      target: RecordTarget.fromAlias(new LoadBalancerTarget(userServiceAlb)),
    });

    new ARecord(this, "ExpenseServiceAlbDnsRecord", {
      zone: privateHostedZone,
      recordName: "expense-service-alb",
      target: RecordTarget.fromAlias(new LoadBalancerTarget(expenseServiceAlb)),
    });

    new ARecord(this, "DsServiceAlbDnsRecord", {
      zone: privateHostedZone,
      recordName: "ds-service-alb",
      target: RecordTarget.fromAlias(new LoadBalancerTarget(dsServiceAlb)),
    });

    kongSecurityGroup.addEgressRule(
      Peer.ipv4(vpc.vpcCidrBlock),
      Port.tcp(80),
      "Allow KONG to access Auth Service ALB"
    );

    // Add Egress rules for direct service ports
    kongSecurityGroup.addEgressRule(
      Peer.ipv4(vpc.vpcCidrBlock),
      Port.tcp(9898),
      "Allow KONG to access the Auth Service directly"
    );

    kongSecurityGroup.addEgressRule(
      Peer.ipv4(vpc.vpcCidrBlock),
      Port.tcp(9810),
      "Allow KONG to access the User Service directly"
    );

    kongSecurityGroup.addEgressRule(
      Peer.ipv4(vpc.vpcCidrBlock),
      Port.tcp(9820),
      "Allow KONG to access the Expense Service directly"
    );

    kongSecurityGroup.addEgressRule(
      Peer.ipv4(vpc.vpcCidrBlock),
      Port.tcp(8010),
      "Allow KONG to access the DS Service directly"
    );

    servicesSecurityGroup.addIngressRule(
      kongSecurityGroup,
      Port.tcp(9898),
      "Allow traffic from KONG to Auth Service"
    );

    authServiceAlb.connections.allowFrom(
      kongSecurityGroup,
      Port.tcp(80),
      "Allow traffic from KONG to Auth Service ALB"
    );

    userServiceAlb.connections.allowFrom(
      kongSecurityGroup,
      Port.tcp(80),
      "Allow traffic from KONG to User Service ALB"
    );

    expenseServiceAlb.connections.allowFrom(
      kongSecurityGroup,
      Port.tcp(80),
      "Allow traffic from KONG to Expense Service ALB"
    );

    dsServiceAlb.connections.allowFrom(
      kongSecurityGroup,
      Port.tcp(80),
      "Allow traffic from KONG to Ds Service ALB"
    );

    const kongFargateService = new FargateService(this, "KongFargateService", {
      cluster: cluster,
      taskDefinition: kongServiceTaskDef,
      desiredCount: 1,
      securityGroups: [kongSecurityGroup],
      vpcSubnets: { subnets: [privateSubnet1, privateSubnet2] },
      assignPublicIp: true,
    });

    const kongAlb = new ApplicationLoadBalancer(this, "KongALB", {
      vpc,
      internetFacing: true,
      vpcSubnets: { subnets: [publicSubnet1, publicSubnet2] },
    });

    const kongTargetGroup = new ApplicationTargetGroup(
      this,
      "KongTargetGroup",
      {
        vpc,
        port: 8000,
        protocol: ApplicationProtocol.HTTP,
        targetType: TargetType.IP,
        healthCheck: {
          path: "/status",
          port: "8001",
          interval: cdk.Duration.seconds(60),
          timeout: cdk.Duration.seconds(30),
          healthyThresholdCount: 2,
          unhealthyThresholdCount: 3,
          healthyHttpCodes: "200-299",
        },
      }
    );

    kongTargetGroup.addTarget(kongFargateService);
    kongAlb.addListener("KongListener", {
      port: 80,
      defaultTargetGroups: [kongTargetGroup],
    });

    // added: allow each ALB SG to reach service ports
    servicesSecurityGroup.connections.allowFrom(
      authServiceAlb,
      Port.tcp(9898),
      "ALB to Auth"
    );
    servicesSecurityGroup.connections.allowFrom(
      userServiceAlb,
      Port.tcp(9810),
      "ALB to User"
    );
    servicesSecurityGroup.connections.allowFrom(
      expenseServiceAlb,
      Port.tcp(9820),
      "ALB to Expense"
    );
    servicesSecurityGroup.connections.allowFrom(
      dsServiceAlb,
      Port.tcp(8010),
      "ALB to DS"
    );

    // ALSO allow ALB to contact Kong task on both ports:
    kongFargateService.connections.allowFrom(
      kongAlb,
      Port.tcp(8000),
      "ALB to Kong proxy"
    );
    kongFargateService.connections.allowFrom(
      kongAlb,
      Port.tcp(8001),
      "ALB to Kong admin health"
    );
    //added

    new cdk.CfnOutput(this, "KongEndPoint", {
      value: kongAlb.loadBalancerDnsName,
      description: "Kong API Gateway endpoint",
    });
  }
}
